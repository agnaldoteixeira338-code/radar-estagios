import request from 'supertest';
import { DOMINIO_VISITANTE, PERFIL_VISITANTE } from '../src/auth/visitante';
import { criarAppTeste, criarPerfisFalso, criarUsuariosFalso } from './appTeste';

function montar(sobrescrever: Parameters<typeof criarAppTeste>[0] = {}) {
  const usuarios = criarUsuariosFalso();
  const perfis = criarPerfisFalso();
  const app = criarAppTeste({
    usuariosRepositorio: usuarios.repositorio,
    perfisRepositorio: perfis.repositorio,
    ...sobrescrever,
  });
  return { app, usuarios, perfis };
}

describe('POST /auth/visitante', () => {
  it('cria uma conta temporária com perfil de exemplo e devolve um token que funciona', async () => {
    const { app, usuarios, perfis } = montar();

    const resposta = await request(app).post('/auth/visitante');

    expect(resposta.status).toBe(201);
    expect(resposta.body.usuario.nome).toBe('Visitante');
    expect(resposta.body.usuario.email).toMatch(new RegExp(`^visitante-[0-9a-f-]{36}@${DOMINIO_VISITANTE.replace(/\./g, '\\.')}$`));
    expect(JSON.stringify(resposta.body)).not.toMatch(/senha|hash/i);
    expect(usuarios.usuarios).toHaveLength(1);
    expect(perfis.perfis.get(resposta.body.usuario.id)).toEqual(PERFIL_VISITANTE);

    const perfil = await request(app).get('/perfil').set('Authorization', `Bearer ${resposta.body.token}`);
    expect(perfil.status).toBe(200);
    expect(perfil.body.habilidades).toEqual(PERFIL_VISITANTE.habilidades);
  });

  it('cada visitante ganha a própria conta, para um não atrapalhar o outro', async () => {
    const { app, usuarios } = montar();

    const a = await request(app).post('/auth/visitante');
    const b = await request(app).post('/auth/visitante');

    expect(a.body.usuario.id).not.toBe(b.body.usuario.id);
    expect(usuarios.usuarios).toHaveLength(2);
  });

  it('apaga as contas de visitante com mais de 24 horas, sem tocar nas contas normais', async () => {
    const { app, usuarios } = montar();
    await request(app).post('/auth/cadastro').send({ email: 'pessoa@exemplo.com', senha: 'senha-forte-123' });
    await request(app).post('/auth/visitante');
    // Envelhece tudo em 25 horas.
    for (const u of usuarios.usuarios) u.criadoEm = new Date(Date.now() - 25 * 60 * 60 * 1000);

    await request(app).post('/auth/visitante');

    const emails = usuarios.usuarios.map((u) => u.email);
    expect(emails).toContain('pessoa@exemplo.com');
    expect(emails.filter((e) => e.endsWith(`@${DOMINIO_VISITANTE}`))).toHaveLength(1); // só o novo
  });

  it('não deixa ninguém entrar numa conta de visitante pelo login com senha', async () => {
    const { app } = montar();
    const visitante = await request(app).post('/auth/visitante');

    const login = await request(app)
      .post('/auth/login')
      .send({ email: visitante.body.usuario.email, senha: 'qualquer-senha-123' });

    expect(login.status).toBe(401);
  });

  it('recusa cadastro normal com e-mail do domínio de visitante', async () => {
    const { app } = montar();

    const resposta = await request(app)
      .post('/auth/cadastro')
      .send({ email: `alguem@${DOMINIO_VISITANTE}`, senha: 'senha-forte-123' });

    expect(resposta.status).toBe(400);
  });

  it('limita quantas contas de visitante o mesmo IP cria', async () => {
    const { app } = montar({ limiteVisitantes: 2 });

    await request(app).post('/auth/visitante');
    await request(app).post('/auth/visitante');
    const terceira = await request(app).post('/auth/visitante');

    expect(terceira.status).toBe(429);
  });
});

describe('DELETE /conta (visitante)', () => {
  it('o visitante sai e apaga a conta sem precisar de senha', async () => {
    const { app, usuarios } = montar();
    const visitante = await request(app).post('/auth/visitante');

    const resposta = await request(app).delete('/conta').set('Authorization', `Bearer ${visitante.body.token}`).send({});

    expect(resposta.status).toBe(204);
    expect(usuarios.usuarios).toHaveLength(0);
  });

  it('conta normal continua exigindo a senha', async () => {
    const { app } = montar();
    const cadastro = await request(app).post('/auth/cadastro').send({ email: 'pessoa@exemplo.com', senha: 'senha-forte-123' });

    const resposta = await request(app).delete('/conta').set('Authorization', `Bearer ${cadastro.body.token}`).send({});

    expect(resposta.status).toBe(400);
  });
});
