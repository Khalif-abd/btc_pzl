import { 
  TELEGRAM_BOT_TOKEN, 
  TELEGRAM_CHAT_ID, 
  API_TIMEOUT,
  NOTIFICATION_MESSAGES,
  ADDRESS_TYPE_LABELS
} from './constants.js';

/**
 * Отправляет сообщение в Telegram
 * @param {string} message - Текст сообщения
 * @param {Object} options - Дополнительные опции
 * @returns {Promise<boolean>} Результат отправки
 */
export async function sendTelegramMessage(message, options = {}) {
  // Проверяем наличие токена и chat_id
  if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN === 'YOUR_BOT_TOKEN_HERE') {
    console.warn('Telegram bot token not configured');
    return false;
  }
  
  if (!TELEGRAM_CHAT_ID || TELEGRAM_CHAT_ID === 'YOUR_CHAT_ID_HERE') {
    console.warn('Telegram chat ID not configured');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    const payload = {
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...options
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Telegram API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    if (!result.ok) {
      throw new Error(`Telegram API error: ${result.description}`);
    }

    console.log('Telegram message sent successfully');
    return true;

  } catch (error) {
    console.error('Error sending Telegram message:', error);
    return false;
  }
}

/**
 * Форматирует найденные биткоины для уведомления
 * @param {Object} foundRecord - Запись с найденными биткоинами
 * @param {Object} settings - Настройки поиска
 * @returns {string} Отформатированное сообщение
 */
export function formatBitcoinFoundMessage(foundRecord, settings) {
  const { privateKey, addresses, balance, totalReceived, pageNumber } = foundRecord;
  const { fromBit, toBit, fromPercent, toPercent, recordsPerPage, addressTypes } = settings;
  
  // Форматируем типы адресов
  const addressTypeNames = addressTypes
    .map(type => ADDRESS_TYPE_LABELS[type] || type)
    .join(', ');

  // Создаем URL со всеми параметрами
  const urlParams = new URLSearchParams({
    page: pageNumber,
    limit: recordsPerPage,
    types: addressTypes.join(','),
    fromBit,
    toBit,
    fromPer: fromPercent,
    toPer: toPercent,
    workMode: 'online'
  });
  
  const pageUrl = `${window.location.origin}${window.location.pathname}?${urlParams.toString()}`;

  let message = `${NOTIFICATION_MESSAGES.BITCOIN_FOUND}\n\n`;
  message += `💰 <b>Баланс</b>: ${balance.toFixed(8)} BTC\n`;
  message += `📈 <b>Всего получено</b>: ${totalReceived.toFixed(8)} BTC\n\n`;
  message += `📄 <b>Страница</b>: ${pageNumber}\n`;
  message += `🔢 <b>Диапазон бит</b>: ${fromBit} - ${toBit}\n`;
  message += `📊 <b>Диапазон %</b>: ${fromPercent}% - ${toPercent}%\n`;
  message += `📋 <b>Записей на странице</b>: ${recordsPerPage}\n`;
  message += `🏷️ <b>Типы адресов</b>: ${addressTypeNames}\n\n`;
  message += `🔑 <b>Приватные ключи и адреса</b>:\n`;

  // Добавляем информацию по каждому типу адреса
  addressTypes.forEach(type => {
    const address = addresses[type];
    if (!address) return;

    const typeLabel = ADDRESS_TYPE_LABELS[type] || type;
    const wif = type.includes('Uncompressed') ? privateKey.wifUncompressed : privateKey.wifCompressed;
    
    message += `\n<b>${typeLabel.toUpperCase()}</b>: <code>${address}</code>\n`;
    message += `<b>WIF</b>: <code>${wif}</code>\n`;
    message += `<b>HEX</b>: <code>${privateKey.hex}</code>\n`;
    message += `<b>Баланс</b>: ${balance.toFixed(8)} BTC\n`;
    message += `<b>Получено</b>: ${totalReceived.toFixed(8)} BTC\n`;
  });

  message += `\n🌐 <b>Ссылка</b>: <a href="${pageUrl}">Открыть страницу</a>`;

  return message;
}

/**
 * Форматирует найденные совпадения для уведомления (офлайн режим)
 * @param {Object[]} foundMatches - Массив найденных совпадений
 * @param {Object} settings - Настройки поиска
 * @returns {string} Отформатированное сообщение
 */
export function formatMatchesFoundMessage(foundMatches, settings) {
  const { fromBit, toBit, fromPercent, toPercent, recordsPerPage, addressTypes, pageNumber, pageUrl } = settings;

  // Форматируем типы адресов
  const addressTypeNames = addressTypes
    .map(type => ADDRESS_TYPE_LABELS[type] || type)
    .join(', ');

  const hasPage = pageNumber != null && pageNumber !== '' && pageNumber !== '—';

  let message = `${NOTIFICATION_MESSAGES.MATCH_FOUND}\n\n`;
  if (hasPage) message += `📄 <b>Страница</b>: ${pageNumber}\n`;
  message += `🔢 <b>Диапазон бит</b>: ${fromBit} - ${toBit}\n`;
  message += `📊 <b>Диапазон %</b>: ${fromPercent}% - ${toPercent}%\n`;
  message += `📋 <b>Записей на странице</b>: ${recordsPerPage}\n`;
  message += `🏷️ <b>Типы адресов</b>: ${addressTypeNames}\n\n`;
  message += `🔍 <b>Найденные совпадения (${foundMatches.length})</b>:\n`;

  // Добавляем информацию по каждому найденному совпадению
  foundMatches.forEach((match, index) => {
    const { privateKey, matchedAddress, addressType } = match;
    const typeLabel = ADDRESS_TYPE_LABELS[addressType] || addressType;
    const wif = addressType.includes('Uncompressed') ? privateKey.wifUncompressed : privateKey.wifCompressed;

    message += `\n<b>${index + 1}. ${typeLabel.toUpperCase()}</b>: <code>${matchedAddress}</code>\n`;
    if (wif) message += `<b>WIF</b>: <code>${wif}</code>\n`;
    message += `<b>HEX</b>: <code>${privateKey.hex}</code>\n`;
    if (privateKey.decimal) message += `<b>Decimal</b>: <code>${privateKey.decimal}</code>\n`;
  });

  // Ссылку показываем только когда есть страница для открытия.
  if (hasPage && pageUrl) {
    message += `\n🌐 <b>Ссылка</b>: <a href="${pageUrl}">Открыть страницу ${pageNumber}</a>`;
  }

  return message;
}

/**
 * Отправляет уведомление о найденных биткоинах
 * @param {Object} foundRecord - Запись с найденными биткоинами
 * @param {Object} settings - Настройки поиска
 * @returns {Promise<boolean>} Результат отправки
 */
export async function notifyBitcoinFound(foundRecord, settings) {
  try {
    const message = formatBitcoinFoundMessage(foundRecord, settings);
    return await sendTelegramMessage(message);
  } catch (error) {
    console.error('Error sending Bitcoin found notification:', error);
    return false;
  }
}

/**
 * Отправляет уведомление о найденных совпадениях
 * @param {Object[]} foundMatches - Массив найденных совпадений
 * @param {Object} settings - Настройки поиска
 * @returns {Promise<boolean>} Результат отправки
 */
export async function notifyMatchesFound(foundMatches, settings) {
  try {
    const message = formatMatchesFoundMessage(foundMatches, settings);
    return await sendTelegramMessage(message);
  } catch (error) {
    console.error('Error sending matches found notification:', error);
    return false;
  }
}

/**
 * Отправляет простое уведомление
 * @param {string} messageKey - Ключ сообщения из NOTIFICATION_MESSAGES
 * @param {string} additionalInfo - Дополнительная информация
 * @returns {Promise<boolean>} Результат отправки
 */
export async function sendSimpleNotification(messageKey, additionalInfo = '') {
  try {
    const baseMessage = NOTIFICATION_MESSAGES[messageKey] || messageKey;
    const message = additionalInfo ? `${baseMessage}\n\n${additionalInfo}` : baseMessage;
    return await sendTelegramMessage(message);
  } catch (error) {
    console.error('Error sending simple notification:', error);
    return false;
  }
}

/**
 * Проверяет конфигурацию Telegram
 * @returns {boolean} Результат проверки
 */
export function isTelegramConfigured() {
  return (
    TELEGRAM_BOT_TOKEN &&
    TELEGRAM_BOT_TOKEN !== 'YOUR_BOT_TOKEN_HERE' &&
    TELEGRAM_CHAT_ID &&
    TELEGRAM_CHAT_ID !== 'YOUR_CHAT_ID_HERE'
  );
}

/**
 * Тестирует отправку сообщения в Telegram
 * @returns {Promise<boolean>} Результат теста
 */
export async function testTelegramConnection() {
  const testMessage = '🧪 <b>Тест подключения Bitcoin Scanner</b>\n\nЕсли вы видите это сообщение, уведомления настроены правильно!';
  return await sendTelegramMessage(testMessage);
} 