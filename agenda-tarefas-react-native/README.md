# Agenda de Tarefas

Aplicativo móvel em React Native, Expo e TypeScript, com cadastro, login, calendário mensal, criação, edição, exclusão e notificações locais opcionais.

## Executar

Com Node.js compatível com Expo, entre nesta pasta e execute:

```bash
npm install
npx expo install --fix
npx expo start
```

Abra em aparelho ou emulador compatível. Para verificar tipos: `npm run typecheck`.

## Estrutura

App.tsx coordena a aplicação; screens/ contém três telas; services/ contém autenticação, registros, armazenamento e notificações; types.ts e utils/date.ts definem tipos e funções de data.

Dados locais no AsyncStorage; sessão e hashes no SecureStore. Não há backend remoto. Notificações são pontuais e dependem de permissões; teste em aparelho real. Não armazene dados sensíveis nesta versão demonstrativa.
