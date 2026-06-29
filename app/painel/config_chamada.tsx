import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, Alert, ActivityIndicator, StatusBar, TextInput, Modal } from 'react-native';
import { router, Stack } from 'expo-router';
import { db, auth } from '../../src/firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, limit } from 'firebase/firestore';
import { StatusChamada } from '../../src/types';

const LISTA_PADRAO_CHAMADA = [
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

const OPCOES_STATUS: { id: StatusChamada; label: string }[] = [
  { id: 'presente', label: '✔ Presente' },
  { id: 'ausente', label: '❌ Ausente' },
  { id: '-25', label: '⚠️ -25 Pts' },
  { id: 'j1', label: '⭐ J1 (-1pt)' },
];

export default function ConfigChamadaScreen() {
  const [acolhidos, setAcolhidos] = useState<any[]>([]);
  const [eventoSelecionado, setEventoSelecionado] = useState<any>(LISTA_PADRAO_CHAMADA[0]);
  const [presencas, setPresencas] = useState<{ [key: string]: StatusChamada }>({});
  const [observacoes, setObservacoes] = useState<{ [key: string]: string }>({});
  const [alunoSelecionadoMenu, setAlunoSelecionadoMenu] = useState<string | null>(null);
  const [novoNome, setNovoNome] = useState('');
  const [adicionando, setAdicionando] = useState(false);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [jaFinalizada, setJaFinalizada] = useState(false);
  const [nomeOperador, setNomeOperador] = useState<string>('Carregando...');
  const [dataSimuladaStr, setDataSimuladaStr] = useState(() => new Date().toLocaleDateString('pt-BR'));

  const emailLogado = auth.currentUser?.email || "";

  const parseData = (str: string) => {
    const [d, m, a] = str.split('/').map(Number);
    return new Date(a, m - 1, d);
  };

  const hoje = parseData(dataSimuladaStr);
  const diaSemana = hoje.getDay();
  const ehFimDeSemana = diaSemana === 0 || diaSemana === 6;

  const alterarData = (dias: number) => {
    const nova = new Date(hoje);
    nova.setDate(nova.getDate() + dias);
    setDataSimuladaStr(nova.toLocaleDateString('pt-BR'));
  };
  const voltarHoje = () => setDataSimuladaStr(new Date().toLocaleDateString('pt-BR'));
  const obterDataHojeStr = () => dataSimuladaStr;

  useEffect(() => {
    async function carregarDadosIniciais() {
      try {
        if (emailLogado) {
          const qUsuario = query(collection(db, "usuarios"), where("email", "==", emailLogado), limit(1));
          const snapshotUsuario = await getDocs(qUsuario);
          if (!snapshotUsuario.empty) {
            const dadosUser = snapshotUsuario.docs[0].data();
            setNomeOperador(dadosUser.nomeCompleto || dadosUser.nome || emailLogado);
          } else { setNomeOperador(emailLogado); }
        }

        const snapshotAcolhidos = await getDocs(collection(db, "acolhidos"));
        const listaAcolhidos: any[] = [];
        const listaPresencasIniciais: { [key: string]: StatusChamada } = {};

        snapshotAcolhidos.forEach((doc) => {
          const dados = doc.data();
          listaAcolhidos.push({ id: doc.id, nome: dados.nomeCompleto || dados.nome || "Sem Nome" });
          listaPresencasIniciais[doc.id] = 'presente';
        });

        listaAcolhidos.sort((a, b) => a.nome.localeCompare(b.nome));
        setAcolhidos(listaAcolhidos);
        setPresencas(listaPresencasIniciais);
      } catch (error) {
        Alert.alert("Erro", "Erro ao carregar os dados.");
      } finally { setCarregando(false); }
    }
    carregarDadosIniciais();
  }, [emailLogado]);

  useEffect(() => {
    async function verificarStatusEvento() {
      if (ehFimDeSemana) return;
      if (!eventoSelecionado || acolhidos.length === 0) return;
      try {
        const qCheck = query(
          collection(db, "chamadas_presenca"),
          where("evento", "==", eventoSelecionado.nome),
          where("dataChamada", "==", obterDataHojeStr()),
        );
        const snapshot = await getDocs(qCheck);

        if (!snapshot.empty) {
          setJaFinalizada(true);
          const dados = snapshot.docs[0].data();
          const pSalvas: { [key: string]: StatusChamada } = {};
          const oSalvas: { [key: string]: string } = {};

          dados.listaPresenca?.forEach((aluno: any) => {
            pSalvas[aluno.idAcolhido] = aluno.statusChamada;
            oSalvas[aluno.idAcolhido] = aluno.observacao || "";
          });
          setPresencas(pSalvas);
          setObservacoes(oSalvas);
        } else {
          setJaFinalizada(false);
          const pNovas: { [key: string]: StatusChamada } = {};
          acolhidos.forEach(a => pNovas[a.id] = 'presente');
          setPresencas(pNovas);
          setObservacoes({});
        }
      } catch (e) { console.error(e); }
    }
    verificarStatusEvento();
  }, [eventoSelecionado, acolhidos, ehFimDeSemana, dataSimuladaStr]);

  const abrirMenuAluno = (id: string) => {
    if (jaFinalizada) return;
    setAlunoSelecionadoMenu(id);
  };

  const selecionarStatusDropdown = (status: StatusChamada) => {
    if (alunoSelecionadoMenu) {
      setPresencas(prev => ({ ...prev, [alunoSelecionadoMenu]: status }));
      setAlunoSelecionadoMenu(null);
    }
  };

  const confirmarRemocao = (id: string, nome: string) => {
    Alert.alert(
      "Remover Acolhido",
      `Tem certeza que deseja remover "${nome}" da chamada?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "acolhidos", id));
              setAcolhidos(prev => prev.filter(a => a.id !== id));
            } catch {
              Alert.alert("Erro", "Falha ao remover o acolhido.");
            }
          },
        },
      ]
    );
  };

  const adicionarAcolhido = async () => {
    if (novoNome.trim() === '') {
      Alert.alert("Atenção", "Digite o nome do acolhido!");
      return;
    }
    setAdicionando(true);
    try {
      const nomeUpper = novoNome.trim().toUpperCase();
      const docRef = await addDoc(collection(db, "acolhidos"), {
        nomeCompleto: nomeUpper,
        dataCadastro: new Date().toISOString()
      });
      const novoAluno = { id: docRef.id, nome: nomeUpper };
      setAcolhidos(prev => {
        const atualizado = [...prev, novoAluno];
        atualizado.sort((a, b) => a.nome.localeCompare(b.nome));
        return atualizado;
      });
      setPresencas(prev => ({ ...prev, [docRef.id]: 'presente' }));
      setNovoNome('');
    } catch (error) {
      Alert.alert("Erro", "Não foi possível adicionar o acolhido.");
    } finally {
      setAdicionando(false);
    }
  };

  const finalizarChamada = async () => {
    if (acolhidos.length === 0 || jaFinalizada) return;
    setSalvando(true);
    try {
      const listaFinalizada = acolhidos.map(item => {
        const status = presencas[item.id] || 'presente';
        let pontos = 0;
        if (status === 'presente') pontos = eventoSelecionado.pontos;
        else if (status === 'ausente') pontos = 0;
        else if (status === '-25') pontos = -25;
        else if (status === 'j1') pontos = -1;

        return {
          idAcolhido: item.id,
          nome: item.nome,
          statusChamada: status,
          pontosGerados: pontos,
          observacao: status === '-25' ? (observacoes[item.id] || "") : ""
        };
      });

      await addDoc(collection(db, "chamadas_presenca"), {
        evento: eventoSelecionado.nome,
        dataChamada: obterDataHojeStr(),
        dataHoraISO: new Date().toISOString(),
        monitorResponsavel: nomeOperador,
        monitorEmail: emailLogado,
        listaPresenca: listaFinalizada
      });

      Alert.alert("Sucesso", "Chamada finalizada e travada!");
      setJaFinalizada(true);
    } catch (error) {
      Alert.alert("Erro", "Falha ao salvar.");
    } finally { setSalvando(false); }
  };

  const processarFinalizarDia = async () => {
    setSalvando(true);
    try {
      const qHoje = query(
        collection(db, "chamadas_presenca"),
        where("dataChamada", "==", obterDataHojeStr())
      );
      const snapshot = await getDocs(qHoje);

      const eventosFeitos = new Set<string>();
      snapshot.forEach(doc => {
        eventosFeitos.add(doc.data().evento);
      });

      const pendentes = LISTA_PADRAO_CHAMADA.filter(item => !eventosFeitos.has(item.nome));

      if (pendentes.length === 0) {
        Alert.alert("Tudo Pronto!", "Todas as chamadas do dia já foram realizadas.");
        setSalvando(false);
        return;
      }

      Alert.alert(
        "Chamadas Pendentes",
        `Ainda restam ${pendentes.length} chamadas para hoje.\n\nDeseja finalizar todas as pendentes com PRESENÇA para todos os alunos?`,
        [
          {
            text: "Cancelar",
            style: "cancel",
            onPress: () => setSalvando(false)
          },
          {
            text: "Sim, Presença Geral",
            onPress: async () => {
              try {
                const listaPresencaPadrao = acolhidos.map(item => ({
                  idAcolhido: item.id,
                  nome: item.nome,
                  statusChamada: 'presente' as StatusChamada,
                  pontosGerados: 1,
                  observacao: ""
                }));

                for (const eventoPend of pendentes) {
                  const qCheck = query(
                    collection(db, "chamadas_presenca"),
                    where("evento", "==", eventoPend.nome),
                    where("dataChamada", "==", obterDataHojeStr()),
                    limit(1)
                  );
                  const checkSnap = await getDocs(qCheck);
                  if (!checkSnap.empty) continue;

                  const listaComPontosAjustados = listaPresencaPadrao.map(p => ({
                    ...p,
                    pontosGerados: eventoPend.pontos
                  }));

                  await addDoc(collection(db, "chamadas_presenca"), {
                    evento: eventoPend.nome,
                    dataChamada: obterDataHojeStr(),
                    dataHoraISO: new Date().toISOString(),
                    monitorResponsavel: `${nomeOperador} (Sistema - Fim de Dia)`,
                    monitorEmail: emailLogado,
                    listaPresenca: listaComPontosAjustados
                  });
                }

                Alert.alert("Sucesso", "Todas as chamadas do dia foram completadas!");
                router.back();
              } catch (e) {
                Alert.alert("Erro", "Falha ao finalizar chamadas pendentes.");
                setSalvando(false);
              }
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert("Erro", "Não foi possível checar as pendências.");
    } finally {
      setSalvando(false);
    }
  };

  const configBotao = (status: StatusChamada) => {
    if (status === 'presente') return { style: styles.btnP, txt: "✔ Presente" };
    if (status === 'ausente') return { style: styles.btnA, txt: "❌ Ausente" };
    if (status === '-25') return { style: styles.btn25, txt: "⚠️ -25 Pts" };
    return { style: styles.btnJ1, txt: "⭐ J1 (-1pt)" };
  };

  if (carregando) return <View style={styles.center}><ActivityIndicator size="large" color="#FFCC00" /></View>;

  if (ehFimDeSemana) {
    return (
      <SafeAreaView style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="light-content" backgroundColor="#121212" />
        <View style={styles.header}>
          <Text style={styles.titulo}>📵 Fim de Semana</Text>
          <Text style={styles.subMonitor}>Chamada disponível apenas de segunda a sexta.</Text>
        </View>
        <View style={styles.dateRow}>
          <TouchableOpacity onPress={() => alterarData(-1)} style={styles.dateBtn}>
            <Text style={styles.dateBtnTxt}>◀</Text>
          </TouchableOpacity>
          <Text style={styles.dateTxt}>{dataSimuladaStr}</Text>
          <TouchableOpacity onPress={() => alterarData(1)} style={styles.dateBtn}>
            <Text style={styles.dateBtnTxt}>▶</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={voltarHoje} style={styles.dateBtnHoje}>
            <Text style={styles.dateBtnHojeTxt}>Hoje</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.lista}>
          <View style={styles.cardResumo}>
            <Text style={styles.tituloSecao}>📞 Fim de Semana</Text>
            <Text style={styles.descricao}>Navegue até um dia útil para registrar chamadas.</Text>
          </View>
          <TouchableOpacity style={styles.btnVoltar} onPress={() => router.back()}>
            <Text style={styles.txtVoltar}>Voltar ao Painel</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" backgroundColor="#121212" />

      <View style={styles.header}>
        <Text style={styles.titulo}>Chamada de Presença</Text>
        <Text style={styles.subMonitor}>👤 Monitor: <Text style={{ color: '#FFCC00' }}>{nomeOperador}</Text></Text>
        {jaFinalizada && <View style={styles.lockBadge}><Text style={styles.lockTxt}>🔒 REGISTRO TRAVADO</Text></View>}
      </View>

      <View style={styles.dateRow}>
        <TouchableOpacity onPress={() => alterarData(-1)} style={styles.dateBtn}>
          <Text style={styles.dateBtnTxt}>◀</Text>
        </TouchableOpacity>
        <Text style={styles.dateTxt}>{dataSimuladaStr}</Text>
        <TouchableOpacity onPress={() => alterarData(1)} style={styles.dateBtn}>
          <Text style={styles.dateBtnTxt}>▶</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={voltarHoje} style={styles.dateBtnHoje}>
          <Text style={styles.dateBtnHojeTxt}>Hoje</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.areaTabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {LISTA_PADRAO_CHAMADA.map((tipo) => (
            <TouchableOpacity
              key={tipo.id}
              disabled={salvando}
              style={[styles.tab, eventoSelecionado.nome === tipo.nome && styles.tabAtiva]}
              onPress={() => setEventoSelecionado(tipo)}
            >
              <Text style={[styles.tabTxt, eventoSelecionado.nome === tipo.nome && styles.tabTxtAtiva]}>{tipo.nome}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.lista}>
        {acolhidos.map((item) => {
          const status = presencas[item.id] || 'presente';
          const ui = configBotao(status);
          return (
            <View key={item.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.nome} numberOfLines={1}>{item.nome.toUpperCase()}</Text>
                <TouchableOpacity
                  style={[styles.btnStatus, ui.style, jaFinalizada && { opacity: 0.5 }]}
                  onPress={() => abrirMenuAluno(item.id)}
                  disabled={jaFinalizada || salvando}
                >
                  <Text style={styles.txtStatus}>{ui.txt}  ▼</Text>
                </TouchableOpacity>
              </View>
              {status === '-25' && (
                <TextInput
                  style={styles.obs}
                  placeholder="Justificativa penalidade..."
                  placeholderTextColor="#555"
                  value={observacoes[item.id] || ""}
                  onChangeText={(t) => setObservacoes({ ...observacoes, [item.id]: t })}
                  editable={!jaFinalizada}
                />
              )}
            </View>
          );
        })}
      </ScrollView>

      <Modal visible={alunoSelecionadoMenu !== null} transparent animationType="fade">
        <TouchableOpacity style={styles.modalContainer} activeOpacity={1} onPress={() => setAlunoSelecionadoMenu(null)}>
          <View style={styles.modalConteudo}>
            <Text style={styles.modalTitulo}>Alterar Status</Text>
            {OPCOES_STATUS.map((opcao) => (
              <TouchableOpacity
                key={opcao.id}
                style={styles.itemOpcao}
                onPress={() => selecionarStatusDropdown(opcao.id)}
              >
                <Text style={styles.textoItemOpcao}>{opcao.label}</Text>
              </TouchableOpacity>
            ))}
            <View style={styles.divisorModal} />
            <TouchableOpacity
              style={styles.itemOpcao}
              onPress={() => {
                const aluno = acolhidos.find(a => a.id === alunoSelecionadoMenu);
                setAlunoSelecionadoMenu(null);
                if (aluno) confirmarRemocao(aluno.id, aluno.nome);
              }}
            >
              <Text style={styles.textoRemoverModal}>🗑️ Remover Acolhido</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btnFinalizar, jaFinalizada && styles.btnLock]}
          onPress={finalizarChamada}
          disabled={salvando || jaFinalizada}
        >
          {salvando && !jaFinalizada ? <ActivityIndicator color="#121212" /> : <Text style={styles.txtFinalizar}>{jaFinalizada ? "Chamada Concluída" : "Finalizar Chamada"}</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnFinalizarDia}
          onPress={processarFinalizarDia}
          disabled={salvando}
        >
          <Text style={styles.txtFinalizarDia}>🏁 Finalizar Dia</Text>
        </TouchableOpacity>


        <View style={styles.addSection}>
          <Text style={styles.addLabel}>➕ Adicionar Acolhido</Text>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              placeholder="Nome completo..."
              placeholderTextColor="#666"
              value={novoNome}
              onChangeText={setNovoNome}
              autoCapitalize="characters"
            />
            <TouchableOpacity
              style={styles.addBtn}
              onPress={adicionarAcolhido}
              disabled={adicionando || jaFinalizada}
            >
              {adicionando ? (
                <ActivityIndicator color="#121212" size="small" />
              ) : (
                <Text style={styles.addBtnTxt}>Adicionar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#121212' },
  header: { padding: 20 },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#FFCC00' },
  subMonitor: { fontSize: 13, color: '#888', marginTop: 4 },
  lockBadge: { backgroundColor: '#B71C1C', padding: 4, borderRadius: 4, marginTop: 8, alignSelf: 'flex-start' },
  lockTxt: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginBottom: 12 },
  dateBtn: { backgroundColor: '#1E1E1E', padding: 8, borderRadius: 6, borderWidth: 1, borderColor: '#444' },
  dateBtnTxt: { color: '#FFCC00', fontSize: 16, fontWeight: 'bold' },
  dateTxt: { color: '#FFF', fontSize: 15, fontWeight: 'bold', marginHorizontal: 4, minWidth: 90, textAlign: 'center' },
  dateBtnHoje: { backgroundColor: '#333', padding: 8, borderRadius: 6, borderWidth: 1, borderColor: '#FFCC00' },
  dateBtnHojeTxt: { color: '#FFCC00', fontSize: 12, fontWeight: 'bold' },
  areaTabs: { paddingHorizontal: 20, marginBottom: 15 },
  tab: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1E1E1E', marginRight: 8, borderWidth: 1, borderColor: '#333' },
  tabAtiva: { backgroundColor: '#FFCC00', borderColor: '#FFCC00' },
  tabTxt: { color: '#888', fontSize: 12, fontWeight: 'bold' },
  tabTxtAtiva: { color: '#000' },
  lista: { flex: 1, paddingHorizontal: 20 },
  card: { backgroundColor: '#1E1E1E', padding: 12, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#2A2A2A' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nome: { color: '#FFF', fontSize: 15, flex: 1, marginRight: 10 },
  btnStatus: { paddingVertical: 8, borderRadius: 6, width: 125, alignItems: 'center', justifyContent: 'center' },
  btnP: { backgroundColor: '#2E7D32' },
  btnA: { backgroundColor: '#C62828' },
  btn25: { backgroundColor: '#E65100' },
  btnJ1: { backgroundColor: '#1565C0' },
  txtStatus: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  obs: { backgroundColor: '#121212', color: '#FFF', borderRadius: 4, padding: 8, marginTop: 10, fontSize: 12, borderWidth: 1, borderColor: '#333' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalConteudo: { backgroundColor: '#1E1E1E', width: '75%', borderRadius: 8, paddingVertical: 10, borderWidth: 1, borderColor: '#333333' },
  modalTitulo: { color: '#FFF', fontSize: 16, fontWeight: 'bold', textAlign: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
  itemOpcao: { paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
  textoItemOpcao: { color: '#FFF', fontSize: 15, fontWeight: '500' },
  divisorModal: { height: 1, backgroundColor: '#2A2A2A', marginVertical: 4 },
  textoRemoverModal: { color: '#EF5350', fontSize: 15, fontWeight: '500' },
  footer: { padding: 20, backgroundColor: '#161616', gap: 10 },
  btnFinalizar: { backgroundColor: '#FFCC00', padding: 16, borderRadius: 8, alignItems: 'center' },
  btnLock: { backgroundColor: '#333' },
  txtFinalizar: { color: '#121212', fontWeight: 'bold', fontSize: 16 },
  btnFinalizarDia: { backgroundColor: '#1E1E1E', padding: 14, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#444' },
  txtFinalizarDia: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },

  addSection: { marginTop: 8 },
  addLabel: { color: '#AAA', fontSize: 13, marginBottom: 8 },
  addRow: { flexDirection: 'row', gap: 8 },
  addInput: { flex: 1, backgroundColor: '#1E1E1E', color: '#FFF', padding: 12, borderRadius: 8, fontSize: 14, borderWidth: 1, borderColor: '#333' },
  addBtn: { backgroundColor: '#2E7D32', paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  addBtnTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  cardResumo: { marginBottom: 10 },
  tituloSecao: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 8, marginTop: 10 },
  descricao: { color: '#AAA', fontSize: 13, marginBottom: 12, lineHeight: 18 },
  btnVoltar: { backgroundColor: '#222', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20, marginBottom: 40, borderWidth: 1, borderColor: '#444' },
  txtVoltar: { color: '#FFF', fontWeight: 'bold' },
});
