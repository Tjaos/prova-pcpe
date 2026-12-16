# Seguranca

- `anon` e `authenticated` nao podem ler `question_answer_keys`.
- Respostas sao validadas pela RPC `submit_answer`.
- Cadastros exigem e-mail listado em `authorized_users`.
- Administradores sao separados em `user_roles`.
- Chave `service_role` nunca deve ser usada no navegador.
- Producao deve exigir verificacao de e-mail e HTTPS.
