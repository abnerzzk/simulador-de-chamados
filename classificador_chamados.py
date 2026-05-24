# Sistema de classificação de prioridade de chamados de assistência
# Porto Seguro S.A. — PIM I | ADS + Gestão de TI | UNIP 2026

chamados = []

def classificar_prioridade(tipo_servico, local, horario):
    if tipo_servico == 'acidente' or (local == 'via publica' and horario == 'noite'):
        return 'ALTA'
    elif tipo_servico in ['guincho', 'pane seca'] and local == 'via publica':
        return 'MEDIA'
    else:
        return 'BAIXA'

def registrar_chamado(nome_cliente, tipo_servico, local, horario):
    prioridade = classificar_prioridade(tipo_servico, local, horario)
    chamado = {
        'cliente': nome_cliente,
        'servico': tipo_servico,
        'local': local,
        'horario': horario,
        'prioridade': prioridade
    }
    chamados.append(chamado)
    print(f'Chamado de {nome_cliente} -- Prioridade: {prioridade}')

def gerar_relatorio():
    total = len(chamados)
    contagem = {'ALTA': 0, 'MEDIA': 0, 'BAIXA': 0}
    for c in chamados:
        contagem[c['prioridade']] += 1
    print('\n===== RELATORIO DE CHAMADOS =====')
    print(f'Total: {total}')
    for nivel, qtd in contagem.items():
        print(f'  {nivel}: {qtd} ({(qtd/total)*100:.1f}%)')

if __name__ == '__main__':
    registrar_chamado('Carlos Silva',   'acidente',      'via publica', 'noite')
    registrar_chamado('Ana Lima',       'chaveiro',      'residencia',  'dia')
    registrar_chamado('Joao Souza',     'guincho',       'via publica', 'dia')
    registrar_chamado('Maria Oliveira', 'pane seca',     'via publica', 'noite')
    registrar_chamado('Pedro Costa',    'troca de pneu', 'garagem',     'dia')
    gerar_relatorio()
