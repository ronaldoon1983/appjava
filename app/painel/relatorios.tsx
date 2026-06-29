import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, StatusBar, Alert } from 'react-native';
import { Stack, router } from 'expo-router';
import { db } from '../../src/firebase';
import { collection, getDocs } from 'firebase/firestore';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const EVENTOS = [
  { id: '1', nome: 'DESPERTAR', pontos: 1 },
  { id: '2', nome: 'C. DO LIVRO', pontos: 2 },
  { id: '3', nome: 'MATIN.', pontos: 2 },
  { id: '4', nome: 'CAMA (M)', pontos: 2 },
  { id: '5', nome: 'GAVET. (M)', pontos: 2 },
  { id: '6', nome: 'ATIVID. (M)', pontos: 2 },
  { id: '7', nome: 'ALMOÇO', pontos: 1 },
  { id: '8', nome: 'RETORNO', pontos: 1 },
  { id: '9', nome: 'CAMA (T)', pontos: 2 },
  { id: '10', nome: 'GAVET. (T)', pontos: 2 },
  { id: '11', nome: 'ATIVID. (T)', pontos: 2 },
  { id: '12', nome: 'C. TARDE', pontos: 2 },
  { id: '13', nome: 'BANHO', pontos: 2 },
  { id: '14', nome: 'NOT.', pontos: 1 },
  { id: '15', nome: 'JANTAR', pontos: 1 },
  { id: '16', nome: 'DESCAN', pontos: 1 },
];

const PERIODOS = [
  { label: 'Esta Semana', value: 'semana' },
  { label: 'Semana Passada', value: 'semana_passada' },
  { label: 'Este Mês', value: 'mes' },
  { label: 'Todo Período', value: 'todo' },
];

interface LinhaAcolhido {
  nome: string;
  pontosPorEvento: Record<string, number>;
  observacoes: string[];
  total: number;
}

interface RegistroDia {
  evento: string;
  listaPresenca: any[];
}

type ModoRelatorio = 'data' | 'periodo';

export default function RelatoriosScreen() {
  const [carregando, setCarregando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [modo, setModo] = useState<ModoRelatorio>('periodo');
  const [periodo, setPeriodo] = useState('semana');
  const [linhas, setLinhas] = useState<LinhaAcolhido[]>([]);
  const [periodoLabel, setPeriodoLabel] = useState('');
  const [datasDisponiveis, setDatasDisponiveis] = useState<string[]>([]);
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null);
  const [dadosPorDia, setDadosPorDia] = useState<Record<string, RegistroDia[]>>({});

  const getDataInicioFim = (periodoKey: string) => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const diaSemana = hoje.getDay();

    if (periodoKey === 'semana') {
      const segunda = new Date(hoje);
      segunda.setDate(hoje.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana));
      const sexta = new Date(segunda);
      sexta.setDate(segunda.getDate() + 4);
      return { inicio: segunda, fim: sexta, label: `${segunda.toLocaleDateString('pt-BR')} — ${sexta.toLocaleDateString('pt-BR')}` };
    }
    if (periodoKey === 'semana_passada') {
      const segunda = new Date(hoje);
      segunda.setDate(hoje.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana) - 7);
      const sexta = new Date(segunda);
      sexta.setDate(segunda.getDate() + 4);
      return { inicio: segunda, fim: sexta, label: `${segunda.toLocaleDateString('pt-BR')} — ${sexta.toLocaleDateString('pt-BR')}` };
    }
    if (periodoKey === 'mes') {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      const fim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
      return { inicio, fim, label: `${inicio.toLocaleDateString('pt-BR')} — ${fim.toLocaleDateString('pt-BR')}` };
    }
    const inicio = new Date(2020, 0, 1);
    return { inicio, fim: hoje, label: `${inicio.toLocaleDateString('pt-BR')} — ${hoje.toLocaleDateString('pt-BR')}` };
  };

  useEffect(() => {
    if (modo === 'periodo') {
      carregarPorPeriodo();
    } else {
      carregarTodasDatas();
    }
  }, [modo, periodo]);

  const carregarTodasDatas = async () => {
    try {
      setCarregando(true);
      setDataSelecionada(null);

      const snap = await getDocs(collection(db, "chamadas_presenca"));
      const mapaDias: Record<string, RegistroDia[]> = {};
      const datasSet = new Set<string>();

      snap.forEach((doc) => {
        const reg = doc.data();
        if (!reg.dataChamada || !reg.evento) return;

        if (!mapaDias[reg.dataChamada]) mapaDias[reg.dataChamada] = [];
        mapaDias[reg.dataChamada].push({ evento: reg.evento, listaPresenca: reg.listaPresenca || [] });
        datasSet.add(reg.dataChamada);
      });

      setDadosPorDia(mapaDias);

      const datasOrdenadas = Array.from(datasSet).sort((a, b) => {
        const [diaA, mesA, anoA] = a.split('/').map(Number);
        const [diaB, mesB, anoB] = b.split('/').map(Number);
        return new Date(anoB, mesB - 1, diaB).getTime() - new Date(anoA, mesA - 1, diaA).getTime();
      });
      setDatasDisponiveis(datasOrdenadas);
      setPeriodoLabel('');

      setLinhas([]);
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Falha ao carregar dados.");
    } finally {
      setCarregando(false);
    }
  };

  const carregarPorPeriodo = async () => {
    try {
      setCarregando(true);
      setDataSelecionada(null);
      const { inicio, fim, label } = getDataInicioFim(periodo);
      setPeriodoLabel(label);

      const snap = await getDocs(collection(db, "chamadas_presenca"));
      const mapaDias: Record<string, RegistroDia[]> = {};
      const datasSet = new Set<string>();

      snap.forEach((doc) => {
        const reg = doc.data();
        if (!reg.dataChamada || !reg.evento) return;

        const [dia, mes, ano] = reg.dataChamada.split('/').map(Number);
        const dataChamada = new Date(ano, mes - 1, dia);
        if (dataChamada < inicio || dataChamada > fim) return;

        if (!mapaDias[reg.dataChamada]) mapaDias[reg.dataChamada] = [];
        mapaDias[reg.dataChamada].push({ evento: reg.evento, listaPresenca: reg.listaPresenca || [] });
        datasSet.add(reg.dataChamada);
      });

      setDadosPorDia(mapaDias);

      const datasOrdenadas = Array.from(datasSet).sort((a, b) => {
        const [diaA, mesA, anoA] = a.split('/').map(Number);
        const [diaB, mesB, anoB] = b.split('/').map(Number);
        return new Date(anoB, mesB - 1, diaB).getTime() - new Date(anoA, mesA - 1, diaA).getTime();
      });
      setDatasDisponiveis(datasOrdenadas);

      processarDados(mapaDias, null);
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Falha ao carregar dados.");
    } finally {
      setCarregando(false);
    }
  };

  const processarDados = (dados: Record<string, RegistroDia[]>, filtroData: string | null) => {
    const mapa: Record<string, LinhaAcolhido> = {};

    const diasProcessar = filtroData ? [filtroData] : Object.keys(dados);

    diasProcessar.forEach((dataStr) => {
      const registros = dados[dataStr] || [];
      registros.forEach((reg) => {
        reg.listaPresenca.forEach((p: any) => {
          const id = p.idAcolhido || 'unknown';
          const nome = p.nome || 'N/I';
          const pts = Number(p.pontosGerados) || 0;

          if (!mapa[id]) {
            mapa[id] = { nome, pontosPorEvento: {}, observacoes: [], total: 0 };
          }
          mapa[id].nome = nome;
          mapa[id].pontosPorEvento[reg.evento] = (mapa[id].pontosPorEvento[reg.evento] || 0) + pts;
          if (p.observacao) {
            mapa[id].observacoes.push(`${reg.evento}: ${p.observacao}`);
          }
          mapa[id].total += pts;
        });
      });
    });

    setLinhas(Object.values(mapa).sort((a, b) => a.nome.localeCompare(b.nome)));
  };

  const selecionarData = (data: string | null) => {
    setDataSelecionada(data);
    processarDados(dadosPorDia, data);
  };

  const trocarModo = (novoModo: ModoRelatorio) => {
    setModo(novoModo);
    setLinhas([]);
    setDataSelecionada(null);
  };

  const gerarHTML = () => {
    const cabecalhoEventos = EVENTOS.map((ev) =>
      `<th style="background:#000;color:#fff;padding:6px 4px;font-size:9px;text-align:center;border:1px solid #000;min-width:48px">${ev.nome}</th>`
    ).join('');

    const linhasHTML = linhas.map((linha, i) => {
      const eventos = EVENTOS.map((ev) => {
        const pts = linha.pontosPorEvento[ev.nome] || 0;
        return `<td style="padding:4px 4px;font-size:10px;text-align:center;border:1px solid #000">${pts}</td>`;
      }).join('');

      const obs = linha.observacoes.length > 0 ? linha.observacoes.join('; ') : '';
      return `
        <tr>
          <td style="padding:4px 6px;font-size:10px;border:1px solid #000">${linha.nome}</td>
          ${eventos}
          <td style="padding:4px 4px;font-size:9px;border:1px solid #000">${obs}</td>
          <td style="padding:4px 6px;font-size:11px;text-align:center;border:1px solid #000;font-weight:bold">${linha.total}</td>
        </tr>
      `;
    }).join('');

    const resumo = dataSelecionada
      ? `<p style="font-size:12px;">Dia: <strong>${dataSelecionada}</strong></p>`
      : `<p style="font-size:12px;">Período: <strong>${periodoLabel}</strong></p>`;

    return `
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            @page { size: landscape; margin: 8mm; }
            body { font-family: 'Courier New', monospace; color: #000; padding: 5px; }
            h1 { font-size: 16px; margin-bottom: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          </style>
        </head>
        <body>
          <h1>Relatório de Chamadas</h1>
          ${resumo}
          <p style="font-size:10px;">Gerado em ${new Date().toLocaleString('pt-BR')}</p>
          <table>
            <thead>
              <tr>
                <th style="background:#000;color:#fff;padding:6px 6px;font-size:9px;text-align:left;border:1px solid #000;min-width:130px">NOME</th>
                ${cabecalhoEventos}
                <th style="background:#000;color:#fff;padding:6px 4px;font-size:9px;text-align:center;border:1px solid #000;min-width:55px">OBS</th>
                <th style="background:#000;color:#fff;padding:6px 6px;font-size:9px;text-align:center;border:1px solid #000;min-width:45px">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${linhasHTML}
            </tbody>
          </table>
        </body>
      </html>
    `;
  };

  const exportarPDF = async () => {
    try {
      setExportando(true);
      const html = gerarHTML();
      const { uri } = await Print.printToFileAsync({ html });
      const podeCompartilhar = await Sharing.isAvailableAsync();
      if (podeCompartilhar) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Compartilhar Relatório',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert("PDF Gerado", `Arquivo salvo em: ${uri}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Não foi possível gerar o PDF.");
    } finally {
      setExportando(false);
    }
  };

  if (carregando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      <View style={styles.header}>
        <Text style={styles.titulo}>Relatórios</Text>
        {modo === 'periodo' && periodoLabel ? (
          <Text style={styles.subtitulo}>{periodoLabel}</Text>
        ) : modo === 'data' && dataSelecionada ? (
          <Text style={styles.subtitulo}>Dia: {dataSelecionada}</Text>
        ) : null}
      </View>

      <View style={styles.modoRow}>
        <TouchableOpacity
          style={[styles.modoBtn, modo === 'data' && styles.modoBtnAtivo]}
          onPress={() => trocarModo('data')}
        >
          <Text style={[styles.modoBtnTxt, modo === 'data' && styles.modoBtnTxtAtivo]}>📅 Por Data</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modoBtn, modo === 'periodo' && styles.modoBtnAtivo]}
          onPress={() => trocarModo('periodo')}
        >
          <Text style={[styles.modoBtnTxt, modo === 'periodo' && styles.modoBtnTxtAtivo]}>📊 Por Período</Text>
        </TouchableOpacity>
      </View>

      {modo === 'periodo' && (
        <View style={styles.periodoRow}>
          {PERIODOS.map((p) => (
            <TouchableOpacity
              key={p.value}
              style={[styles.periodoBtn, periodo === p.value && styles.periodoBtnAtivo]}
              onPress={() => setPeriodo(p.value)}
            >
              <Text style={[styles.periodoBtnTxt, periodo === p.value && styles.periodoBtnTxtAtivo]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {modo === 'data' && datasDisponiveis.length > 0 && (
        <View style={styles.datasRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {datasDisponiveis.map((data) => (
              <TouchableOpacity
                key={data}
                style={[styles.dataBtn, dataSelecionada === data && styles.dataBtnAtivo]}
                onPress={() => selecionarData(data)}
              >
                <Text style={[styles.dataBtnTxt, dataSelecionada === data && styles.dataBtnTxtAtivo]}>{data}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {modo === 'periodo' && datasDisponiveis.length > 0 && (
        <View style={styles.datasRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.dataBtn, dataSelecionada === null && styles.dataBtnAtivo]}
              onPress={() => selecionarData(null)}
            >
              <Text style={[styles.dataBtnTxt, dataSelecionada === null && styles.dataBtnTxtAtivo]}>Todos</Text>
            </TouchableOpacity>
            {datasDisponiveis.map((data) => (
              <TouchableOpacity
                key={data}
                style={[styles.dataBtn, dataSelecionada === data && styles.dataBtnAtivo]}
                onPress={() => selecionarData(data)}
              >
                <Text style={[styles.dataBtnTxt, dataSelecionada === data && styles.dataBtnTxtAtivo]}>{data}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {modo === 'data' && datasDisponiveis.length === 0 && !carregando && (
        <View style={styles.center}>
          <Text style={styles.vazio}>Nenhum registro encontrado.</Text>
        </View>
      )}

      {linhas.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.vazio}>Nenhum registro encontrado neste período.</Text>
        </View>
      ) : (
        <ScrollView style={styles.tabelaWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View>
              <View style={styles.headerRow}>
                <View style={styles.colNomeHeader}>
                  <Text style={styles.headerText}>NOME</Text>
                </View>
                {EVENTOS.map((ev) => (
                  <View key={ev.id} style={styles.colEvento}>
                    <Text style={styles.headerText} numberOfLines={2}>{ev.nome.replace(' ', '\n')}</Text>
                  </View>
                ))}
                <View style={styles.colObs}>
                  <Text style={styles.headerText}>OBS</Text>
                </View>
                <View style={styles.colTotal}>
                  <Text style={styles.headerText}>TOTAL</Text>
                </View>
              </View>

              {linhas.map((linha, idx) => (
                <View key={idx} style={[styles.dataRow, idx % 2 === 1 && { backgroundColor: '#1A1A1A' }]}>
                  <View style={styles.colNomeHeader}>
                    <Text style={styles.nomeText} numberOfLines={1}>{linha.nome}</Text>
                  </View>
                  {EVENTOS.map((ev) => (
                    <View key={ev.id} style={styles.colEvento}>
                      <Text style={styles.pontoText}>
                        {linha.pontosPorEvento[ev.nome] || 0}
                      </Text>
                    </View>
                  ))}
                  <View style={styles.colObs}>
                    <Text style={styles.obsText} numberOfLines={2}>
                      {linha.observacoes.length > 0 ? linha.observacoes.join('; ') : ''}
                    </Text>
                  </View>
                  <View style={styles.colTotal}>
                    <Text style={styles.totalText}>{linha.total}</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </ScrollView>
      )}

      <View style={styles.botoesInferiores}>
        <TouchableOpacity
          style={[styles.btnExportar, exportando && { opacity: 0.6 }]}
          onPress={exportarPDF}
          disabled={exportando || linhas.length === 0}
        >
          <Text style={styles.btnExportarTxt}>
            {exportando ? 'Gerando PDF...' : '📄 Exportar PDF'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
          <Text style={styles.btnTxt}>Voltar ao Menu</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const COL_EVENTO = 52;
const COL_NOME = 130;
const COL_OBS = 100;
const COL_TOTAL = 55;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  header: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  titulo: { fontSize: 24, fontWeight: 'bold', color: '#FFCC00' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 4 },
  modoRow: { flexDirection: 'row', gap: 8, marginBottom: 12, paddingHorizontal: 16 },
  modoBtn: { flex: 1, backgroundColor: '#1E1E1E', paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#2A2A2A', alignItems: 'center' },
  modoBtnAtivo: { backgroundColor: '#FFCC00', borderColor: '#FFCC00' },
  modoBtnTxt: { color: '#AAA', fontSize: 13, fontWeight: '700' },
  modoBtnTxtAtivo: { color: '#121212' },
  periodoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8, paddingHorizontal: 16 },
  periodoBtn: { backgroundColor: '#1E1E1E', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2A2A2A' },
  periodoBtnAtivo: { backgroundColor: '#FFCC00', borderColor: '#FFCC00' },
  periodoBtnTxt: { color: '#AAA', fontSize: 12, fontWeight: '600' },
  periodoBtnTxtAtivo: { color: '#121212' },
  datasRow: { paddingHorizontal: 16, marginBottom: 8 },
  dataBtn: { backgroundColor: '#1E1E1E', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#2A2A2A', marginRight: 6 },
  dataBtnAtivo: { backgroundColor: '#1565C0', borderColor: '#1565C0' },
  dataBtnTxt: { color: '#AAA', fontSize: 11, fontWeight: '600' },
  dataBtnTxtAtivo: { color: '#FFF' },
  vazio: { color: '#666', textAlign: 'center', marginTop: 40, fontStyle: 'italic', fontSize: 15 },
  tabelaWrapper: { flex: 1, paddingHorizontal: 8 },
  headerRow: { flexDirection: 'row', backgroundColor: '#2A2A2A', borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  headerText: { color: '#FFF', fontSize: 9, fontWeight: 'bold', textAlign: 'center' },
  dataRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#222' },
  colNomeHeader: { width: COL_NOME, paddingVertical: 8, paddingHorizontal: 4, justifyContent: 'center' },
  nomeText: { color: '#FFF', fontSize: 11, fontWeight: '500' },
  colEvento: { width: COL_EVENTO, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#222' },
  pontoText: { color: '#CCC', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  colObs: { width: COL_OBS, paddingVertical: 8, paddingHorizontal: 4, justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#222' },
  obsText: { color: '#888', fontSize: 9 },
  colTotal: { width: COL_TOTAL, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#222', backgroundColor: '#1E1E1E' },
  totalText: { color: '#FFF', fontSize: 13, fontWeight: 'bold' },
  botoesInferiores: { paddingHorizontal: 16, paddingBottom: 16 },
  btnExportar: { backgroundColor: '#1565C0', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  btnExportarTxt: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  btnVoltar: { backgroundColor: '#222', padding: 14, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#444' },
  btnTxt: { color: '#FFF', fontWeight: 'bold' },
});
