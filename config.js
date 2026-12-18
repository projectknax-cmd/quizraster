// Einstellungen für Quizraster. Nach dem Ändern einfach neu hochladen.
window.QR_CONFIG = {
  // Name der Seite (erscheint im Logo, Titel und Fußzeile)
  appName: 'Quizraster',

  // Präfix für Raum-IDs auf dem Vermittlungsserver. Nur ändern, wenn du einen eigenen Server nutzt.
  peerPrefix: 'quizraster-v2-',

  // Vermittlungsserver für den Verbindungsaufbau (PeerJS).
  // null = kostenloser öffentlicher Server von peerjs.com.
  // Eigener Server (z. B. später für den kommerziellen Betrieb):
  // peer: { host: 'peer.deine-domain.de', port: 443, path: '/', secure: true },
  peer: null,

  // TURN-Zugang (empfohlen). Hilft, wenn Uni-, Firmen- oder Mobilfunknetze direkte Verbindungen blocken.
  // Kostenlos: Konto bei metered.ca anlegen (Open Relay, 20 GB/Monat), dort die "TURN Credentials API"-Adresse kopieren
  // und hier eintragen, z. B. 'https://DEINNAME.metered.live/api/v1/turn/credentials?apiKey=…'
  turnUrl: '',

  // STUN/TURN-Server für WebRTC. Ein TURN-Server hilft, wenn Handys im Mobilfunknetz nicht verbinden.
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
    // { urls: 'turn:turn.deine-domain.de:3478', username: '…', credential: '…' }
  ]
};
