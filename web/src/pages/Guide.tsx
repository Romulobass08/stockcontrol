import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowDownUp, ArrowRight, Box, ClipboardList, Fingerprint, LockKeyhole, ShieldCheck, TestTube2, TriangleAlert } from 'lucide-react'
import { styled } from 'styled-components'
import { Button, ErrorMessage, Modal } from '../components.js'
import { Badge, Form, Layout, Neutral, PageHeading, Panel, Row, StockRow } from './Inventory.styles.js'

const steps = [
  { title: 'Acompanhe os saldos', text: 'A visão geral reúne quantidades disponíveis, valor a custo e mercadorias que entraram ou saíram nos últimos 30 dias.', path: '/dashboard', icon: Box },
  { title: 'Identifique o que repor', text: 'Compare o saldo com o mínimo de cada produto. A lista de alertas destaca os itens esgotados e os que atingiram o limite.', path: '/dashboard/alertas', icon: TriangleAlert },
  { title: 'Registre uma entrada ou saída', text: 'O operador seleciona um produto, informa quantidade e motivo e confirma. A simulação desta página permite experimentar uma saída.', path: '#simulacao', icon: ArrowDownUp },
  { title: 'Consulte o histórico', text: 'O histórico mostra quem fez a operação, quando, por qual motivo e como o saldo mudou.', path: '/dashboard/movimentacoes', icon: ClipboardList },
  { title: 'Entenda como os dados são protegidos', text: 'Saldo e histórico são gravados juntos. Retiradas simultâneas conferem o saldo em sequência e reenviar a mesma operação mantém o resultado original.', path: '#integridade', icon: ShieldCheck },
]

const safeguards = [
  { title: 'Transações', icon: ArrowDownUp, text: 'Saldo e histórico são gravados juntos. Se uma etapa falhar, a movimentação inteira é revertida.' },
  { title: 'Controle de concorrência', icon: LockKeyhole, text: 'Se duas retiradas chegarem juntas, a segunda confere o saldo já atualizado antes de descontar.' },
  { title: 'Idempotência', icon: Fingerprint, text: 'Se a confirmação se perder na rede, reenviar o mesmo pedido não desconta o estoque duas vezes.' },
  { title: 'Auditoria', icon: ClipboardList, text: 'O histórico registra quem alterou o saldo, o motivo da operação e os valores antes e depois.' },
  { title: 'Controle de acesso', icon: ShieldCheck, text: 'A consulta é liberada conforme o perfil. Alterações no catálogo e no saldo exigem permissão de operador.' },
  { title: 'Testes automatizados', icon: TestTube2, text: 'Verificam regras como rejeitar saldo insuficiente, preservar o histórico e evitar descontos duplicados.' },
]

const GuideGrid = styled.div`
  display: flex; flex-wrap: wrap; gap: 16px;
  > section { flex: 1 1 290px; }
  svg { color: #fb7185; flex: none; vertical-align: middle; }
  p { color: #c2cbda; }
`
const Process = styled(Row)`
  gap: 12px;
  > span { display: flex; align-items: center; gap: 8px; background: #262c39; padding: 8px 11px; border-radius: 7px; }
`

export function Guide({ local = false }: { local?: boolean }) {
  const base = local ? '/demo' : '/dashboard'
  const [params, setParams] = useSearchParams()
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  const [stepIndex, setStepIndex] = useState(0)
  const [balance, setBalance] = useState(50)
  const [quantity, setQuantity] = useState('15')
  const [events, setEvents] = useState<{ quantity: number; before: number; after: number }[]>([])
  const [feedback, setFeedback] = useState('')
  const [rejected, setRejected] = useState(false)
  const step = steps[stepIndex]
  const StepIcon = step.icon

  function withdraw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const units = Number(quantity)
    if (!Number.isSafeInteger(units) || units <= 0 || units > balance) {
      setRejected(true)
      setFeedback(units > balance ? 'Retirada rejeitada. O saldo disponível é de ' + balance + ' unidades.' : 'Informe uma quantidade inteira maior que zero.')
      return
    }
    setEvents(previous => [{ quantity: units, before: balance, after: balance - units }, ...previous])
    setBalance(balance - units)
    setRejected(false)
    setFeedback('Saída de ' + units + ' unidades registrada na simulação.')
  }

  function closeTour() {
    setParams({}, { replace: true })
  }

  return <Layout>
    <PageHeading><div><h1>Como funciona</h1><p>Veja o caminho de uma mercadoria e experimente uma retirada.</p></div>
      <Button onClick={() => { setStepIndex(0); setParams({ tour: '1' }) }}>Conheça o sistema</Button>
    </PageHeading>
    <Panel><h2>Da chegada à expedição</h2>
      <Process><span><Box size={18} /> Receber mercadoria</span><ArrowRight size={17} aria-hidden="true" />
        <span><ClipboardList size={18} /> Conferir o saldo</span><ArrowRight size={17} aria-hidden="true" />
        <span><ArrowDownUp size={18} /> Registrar a saída</span></Process>
    </Panel>
    <Panel id="simulacao">
      <header><div><h2>Simule uma retirada</h2><p>Caixa de expedição reforçada · saldo inicial de 50 unidades</p></div>
        <Badge>Simulação no navegador</Badge></header>
      <p>As retiradas aqui ficam no seu navegador e não alteram o estoque da empresa fictícia.</p>
      <strong aria-live="polite" style={{ fontSize: '1.55rem' }}>{balance} unidades disponíveis</strong>
      <Form onSubmit={withdraw}>
        <Row><label>Quantidade para retirar<input type="number" min={1} step={1} required value={quantity}
          onChange={event => setQuantity(event.target.value)} /></label></Row>
        <Row><Button type="submit">Simular retirada</Button>
          <Neutral type="button" onClick={() => { setQuantity(String(balance + 1)); setFeedback(''); setRejected(false) }}>Preencher acima do saldo</Neutral>
          <Neutral type="button" onClick={() => { setBalance(50); setQuantity('15'); setEvents([]); setRejected(false); setFeedback('Simulação reiniciada.') }}>Reiniciar</Neutral></Row>
      </Form>
      {feedback && (rejected ? <ErrorMessage>{feedback}</ErrorMessage> : <Badge role="status" $tone="positive">{feedback}</Badge>)}
      <h2>Histórico da simulação</h2>
      {events.length ? events.map((event, index) => <StockRow key={index}><strong>Saída de {event.quantity} unidades</strong>
        <span>{event.before} → {event.after}</span></StockRow>) : <p>Nenhuma retirada registrada.</p>}
    </Panel>
    <section id="integridade"><h2>Como protegemos o estoque</h2></section>
    <GuideGrid>{safeguards.map(({ title, icon: Icon, text }) => <Panel key={title}>
      <h2><Icon size={18} aria-hidden="true" /> {title}</h2><p>{text}</p>
    </Panel>)}</GuideGrid>
    {params.get('tour') === '1' && <Modal title={step.title} close={closeTour}>
      <Badge>Etapa {stepIndex + 1} de {steps.length}</Badge>
      <p><StepIcon size={18} aria-hidden="true" /> {step.text}</p>
      <p>{step.path.startsWith('#') ? <Link to={{ pathname: base + "/como-funciona", hash: step.path }}>Ir para a seção</Link> :
        <Link to={step.path.replace("/dashboard", base)}>Ver no sistema</Link>}</p>
      <Row><Neutral onClick={closeTour}>Fechar</Neutral>
        <Neutral disabled={stepIndex === 0} onClick={() => setStepIndex(index => index - 1)}>Anterior</Neutral>
        <Button onClick={() => stepIndex === steps.length - 1 ? closeTour() : setStepIndex(index => index + 1)}>
          {stepIndex === steps.length - 1 ? 'Concluir' : 'Próximo'}
        </Button></Row>
    </Modal>}
  </Layout>
}
