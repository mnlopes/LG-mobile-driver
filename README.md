# LG Chauffeurs Driver - App Móvel

App nativa para motoristas da LG Chauffeurs, construída com React Native e Expo.

## Funcionalidades

- **Login do Motorista**: Autenticação segura com email/password
- **Dashboard**: Estatísticas diárias e lista de serviços
- **Detalhes do Serviço**: Visualização completa de cada reserva
- **Fluxo de Trabalho**: Aceitar → OnBoarding → Terminar
- **GPS Nativo**: Captura de coordenadas em cada etapa
- **Notificações Push**: Alertas quando novos serviços são atribuídos
- **Navegação**: Integração com Google Maps
- **WhatsApp**: Contacto directo com o cliente

## Design

A app replica exactamente o design da versão web:
- **Navy**: #0A1A36 (cor principal)
- **Copper**: #D69264 (cor de destaque)
- **Background**: #f5f5f5

## Testar com Expo GO

1. Instala o app **Expo GO** no telemóvel (Android ou iOS)

2. No terminal, navega para a pasta `mobile-driver`:
   ```bash
   cd mobile-driver
   ```

3. Instala as dependências:
   ```bash
   npm install
   ```

4. Inicia o servidor de desenvolvimento:
   ```bash
   npx expo start
   ```

5. Abre o Expo GO e lê o QR code que aparece no terminal

## Configuração

O app conecta-se automaticamente ao servidor em `https://lgchauffeurs.com`. 
Para desenvolvimento local, edita o `app.json`:

```json
{
  "expo": {
    "extra": {
      "apiUrl": "http://192.168.x.x:5000"
    }
  }
}
```

## Estrutura do Projeto

```
mobile-driver/
├── app/                    # Expo Router screens
│   ├── _layout.tsx         # Layout principal
│   ├── index.tsx           # Ecrã de Login
│   ├── dashboard.tsx       # Dashboard com lista de serviços
│   └── booking/[id].tsx    # Detalhes do serviço
├── src/
│   ├── components/         # Componentes reutilizáveis
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   └── Input.tsx
│   ├── services/
│   │   └── api.ts          # Cliente API
│   └── theme.ts            # Cores e estilos
├── app.json                # Configuração Expo
├── package.json
└── README.md
```

## Build para Produção

### Android (APK/AAB)

```bash
# Instala EAS CLI
npm install -g eas-cli

# Login na conta Expo
eas login

# Configura o projeto
eas build:configure

# Build Android
eas build --platform android
```

### iOS (IPA)

```bash
# Requer conta Apple Developer
eas build --platform ios
```

## Push Notifications

As notificações push nativas são geridas pelo Expo. Quando o motorista activa as notificações:

1. O app regista um token Expo Push
2. O token é enviado para o servidor
3. Quando um serviço é atribuído, o servidor envia notificação via Expo
4. O motorista recebe a notificação mesmo com a app fechada

## Notas

- A app requer iOS 13+ ou Android 6+
- Requer ligação à internet para funcionar
- As permissões de GPS são pedidas ao aceitar/iniciar serviços
