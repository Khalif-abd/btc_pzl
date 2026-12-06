// Telegram настройки — значения берутся из .env.local (см. .env.example)
export const TELEGRAM_BOT_TOKEN = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN || '';
export const TELEGRAM_CHAT_ID = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID || '';

// Производительность

export const SCAN_INTERVALS = { 
  offline: 100,  // мс - 10 страниц в секунду (время на проверку)
  online: 2000   // мс - 1 скан в 2 секунды (безопасно для API)
};

// Bitcoin константы
export const MAX_PRIVATE_KEY = "0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364140";
export const DEBOUNCE_DELAY = 1000; // мс

// API настройки
export const BLOCKCHAIN_API_URL = 'https://blockchain.info/balance';
export const API_TIMEOUT = 10000; // мс

// Типы Bitcoin адресов
export const ADDRESS_TYPES = {
  P2PKH: 'p2pkh',
  P2PKH_UNCOMPRESSED: 'p2pkhUncompressed', 
  NATIVE_SEGWIT: 'bech32',
  NESTED_SEGWIT: 'p2sh'
};

export const ADDRESS_TYPE_LABELS = {
  [ADDRESS_TYPES.P2PKH]: 'Legacy (P2PKH)',
  [ADDRESS_TYPES.P2PKH_UNCOMPRESSED]: 'Legacy Uncompressed (P2PKH)',
  [ADDRESS_TYPES.NATIVE_SEGWIT]: 'Native SegWit (Bech32)',
  [ADDRESS_TYPES.NESTED_SEGWIT]: 'Nested SegWit (P2SH)'
};

// Режимы работы
export const WORK_MODES = {
  ONLINE: 'online',
  OFFLINE: 'offline'
};

export const WORK_MODE_LABELS = {
  [WORK_MODES.ONLINE]: 'Online (Blockchain API)',
  [WORK_MODES.OFFLINE]: 'Offline (Address List)'
};

// Режимы сканирования
export const SCAN_MODES = {
  RANDOM: 'random',
  SEQUENTIAL: 'sequential'
};

export const SCAN_MODE_LABELS = {
  [SCAN_MODES.RANDOM]: 'Random',
  [SCAN_MODES.SEQUENTIAL]: 'Sequential'
};

// Опции записей на странице
export const RECORDS_PER_PAGE_OPTIONS = [10, 30, 45, 50, 100];

// Диапазоны бит
export const BIT_RANGES = {
  MIN: 1,
  MAX: 256
};

// Процентные диапазоны
export const PERCENT_RANGES = {
  MIN: 1,
  MAX: 100
};

// Ключи localStorage
export const STORAGE_KEYS = {
  ADDRESS_LIST: 'btc-address-list',

  SETTINGS: 'btc-settings'
};

// Сообщения уведомлений
export const NOTIFICATION_MESSAGES = {
  BITCOIN_FOUND: '🎉 НАЙДЕНЫ БИТКОИНЫ! 🎉',
  MATCH_FOUND: '🎯 НАЙДЕНЫ СОВПАДЕНИЯ! 🎯',
  SCAN_STARTED: '🚀 Сканирование запущено',
  SCAN_STOPPED: '⏹️ Сканирование остановлено',
  ERROR_OCCURRED: '❌ Произошла ошибка'
};

// Форматы валют
export const CURRENCY_FORMAT = {
  BTC_DECIMALS: 8,
  DISPLAY_DECIMALS: 8
};

// Настройки по умолчанию
export const DEFAULT_SETTINGS = {
  workMode: WORK_MODES.OFFLINE,
  recordsPerPage: 50,
  addressTypes: [ADDRESS_TYPES.P2PKH, ADDRESS_TYPES.P2PKH_UNCOMPRESSED],
  fromBit: 66,
  toBit: 66,
  fromPercent: 1,
  toPercent: 100,
  scanMode: SCAN_MODES.RANDOM,
  currentPage: 1,
  selectedPuzzle: 66  // ID выбранного пазла (null = ручной режим)
};

// Регулярные выражения для валидации
export const VALIDATION_REGEX = {
  BITCOIN_ADDRESS: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/,
  PRIVATE_KEY_WIF: /^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/,
  PRIVATE_KEY_HEX: /^[0-9a-fA-F]{64}$/
};

// Сетевые настройки Bitcoin
export const BITCOIN_NETWORKS = {
  MAINNET: {
    messagePrefix: '\x18Bitcoin Signed Message:\n',
    bech32: 'bc',
    bip32: {
      public: 0x0488b21e,
      private: 0x0488ade4,
    },
    pubKeyHash: 0x00,
    scriptHash: 0x05,
    wif: 0x80,
  }
};

// Настройки производительности
export const PERFORMANCE_SETTINGS = {
  BATCH_SIZE: 10, // Количество адресов для генерации за раз

  API_RETRY_ATTEMPTS: 3,
  API_RETRY_DELAY: 1000 // мс
}; 