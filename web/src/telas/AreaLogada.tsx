import { useEffect, useState } from 'react'
import { buscarPerfil, ehVisitante, ErroApi, perfilVazio, type Sessao } from '../api'
import { Cabecalho, type Aba } from '../componentes/Cabecalho'
import { MinhaConta } from '../componentes/MinhaConta'
import { Painel } from './Painel'
import { Privacidade } from './Privacidade'
import { TelaPerfil } from './TelaPerfil'

interface Props {
  sessao: Sessao
  aoSair: () => void
  aoExcluirConta: () => void
}

// Tudo o que aparece depois do login: cabeçalho com navegação + a aba escolhida.
// No primeiro acesso (perfil ainda vazio), abre direto em "Meu perfil".
export function AreaLogada({ sessao, aoSair, aoExcluirConta }: Props) {
  const [aba, setAba] = useState<Aba | null>(null)
  const [primeiroAcesso, setPrimeiroAcesso] = useState(false)
  const [lendoPrivacidade, setLendoPrivacidade] = useState(false)

  useEffect(() => {
    let ativo = true
    buscarPerfil(sessao.token)
      .then((perfil) => {
        if (!ativo) return
        const vazio = perfilVazio(perfil)
        setPrimeiroAcesso(vazio)
        setAba(vazio ? 'perfil' : 'vagas')
      })
      .catch((e: ErroApi) => {
        if (!ativo) return
        if (e.status === 401) aoSair()
        else setAba('vagas') // sem perfil carregado, as vagas ainda funcionam (com nota básica)
      })
    return () => {
      ativo = false
    }
  }, [sessao.token, aoSair])

  const visitante = ehVisitante(sessao.usuario.email)

  if (lendoPrivacidade) return <Privacidade aoVoltar={() => setLendoPrivacidade(false)} />

  return (
    <div className="painel">
      <Cabecalho email={visitante ? 'Visitante' : sessao.usuario.email} aba={aba ?? 'vagas'} aoMudarAba={setAba} aoSair={aoSair} />
      {visitante && (
        <p className="aviso-visitante" role="note">
          Você está como visitante, com um perfil de exemplo. Pode mudar o perfil e marcar candidaturas à vontade: esta
          conta é apagada sozinha em 24 horas.
        </p>
      )}
      {aba === null && <p className="sutil">Carregando…</p>}
      {aba === 'vagas' && <Painel token={sessao.token} aoSair={aoSair} />}
      {aba === 'perfil' && (
        <div className="coluna">
          <TelaPerfil
            token={sessao.token}
            primeiroAcesso={primeiroAcesso}
            aoSair={aoSair}
            aoSalvar={() => {
              setPrimeiroAcesso(false)
              setAba('vagas')
            }}
          />
          <MinhaConta
            token={sessao.token}
            email={sessao.usuario.email}
            visitante={visitante}
            aoExcluir={aoExcluirConta}
            aoSair={aoSair}
            verPrivacidade={() => setLendoPrivacidade(true)}
          />
        </div>
      )}
    </div>
  )
}
