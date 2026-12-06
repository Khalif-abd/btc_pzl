import { 
  VALIDATION_REGEX, 
  BIT_RANGES, 
  PERCENT_RANGES, 
  RECORDS_PER_PAGE_OPTIONS,
  ADDRESS_TYPES,
  WORK_MODES,
  SCAN_MODES 
} from './constants.js';

/**
 * Валидирует Bitcoin адрес
 * @param {string} address - Bitcoin адрес
 * @returns {Object} Результат валидации
 */
export function validateBitcoinAddress(address) {
  if (!address || typeof address !== 'string') {
    return { isValid: false, error: 'Адрес не может быть пустым' };
  }

  const trimmedAddress = address.trim();
  
  if (trimmedAddress.length < 26 || trimmedAddress.length > 62) {
    return { isValid: false, error: 'Неверная длина адреса' };
  }

  if (!VALIDATION_REGEX.BITCOIN_ADDRESS.test(trimmedAddress)) {
    return { isValid: false, error: 'Неверный формат Bitcoin адреса' };
  }

  return { isValid: true, address: trimmedAddress };
}

/**
 * Валидирует приватный ключ в WIF формате
 * @param {string} wif - WIF приватный ключ
 * @returns {Object} Результат валидации
 */
export function validateWIFPrivateKey(wif) {
  if (!wif || typeof wif !== 'string') {
    return { isValid: false, error: 'WIF ключ не может быть пустым' };
  }

  const trimmedWif = wif.trim();
  
  if (!VALIDATION_REGEX.PRIVATE_KEY_WIF.test(trimmedWif)) {
    return { isValid: false, error: 'Неверный формат WIF приватного ключа' };
  }

  return { isValid: true, wif: trimmedWif };
}

/**
 * Валидирует приватный ключ в HEX формате
 * @param {string} hex - HEX приватный ключ
 * @returns {Object} Результат валидации
 */
export function validateHEXPrivateKey(hex) {
  if (!hex || typeof hex !== 'string') {
    return { isValid: false, error: 'HEX ключ не может быть пустым' };
  }

  const trimmedHex = hex.trim().toLowerCase();
  
  if (trimmedHex.length !== 64) {
    return { isValid: false, error: 'HEX ключ должен содержать 64 символа' };
  }

  if (!VALIDATION_REGEX.PRIVATE_KEY_HEX.test(trimmedHex)) {
    return { isValid: false, error: 'Неверный формат HEX приватного ключа' };
  }

  return { isValid: true, hex: trimmedHex };
}

/**
 * Валидирует диапазон бит
 * @param {number} fromBit - Минимальный бит
 * @param {number} toBit - Максимальный бит
 * @returns {Object} Результат валидации
 */
export function validateBitRange(fromBit, toBit) {
  const errors = [];

  if (!Number.isInteger(fromBit) || fromBit < BIT_RANGES.MIN || fromBit > BIT_RANGES.MAX) {
    errors.push(`"От (бит)" должно быть целым числом от ${BIT_RANGES.MIN} до ${BIT_RANGES.MAX}`);
  }

  if (!Number.isInteger(toBit) || toBit < BIT_RANGES.MIN || toBit > BIT_RANGES.MAX) {
    errors.push(`"До (бит)" должно быть целым числом от ${BIT_RANGES.MIN} до ${BIT_RANGES.MAX}`);
  }

  if (fromBit > toBit) {
    errors.push('"От (бит)" не может быть больше "До (бит)"');
  }

  return {
    isValid: errors.length === 0,
    errors,
    fromBit: Number(fromBit),
    toBit: Number(toBit)
  };
}

/**
 * Валидирует процентный диапазон
 * @param {number} fromPercent - Минимальный процент
 * @param {number} toPercent - Максимальный процент
 * @returns {Object} Результат валидации
 */
export function validatePercentRange(fromPercent, toPercent) {
  const errors = [];

  if (!Number.isInteger(fromPercent) || fromPercent < PERCENT_RANGES.MIN || fromPercent > PERCENT_RANGES.MAX) {
    errors.push(`"От (%)" должно быть целым числом от ${PERCENT_RANGES.MIN} до ${PERCENT_RANGES.MAX}`);
  }

  if (!Number.isInteger(toPercent) || toPercent < PERCENT_RANGES.MIN || toPercent > PERCENT_RANGES.MAX) {
    errors.push(`"До (%)" должно быть целым числом от ${PERCENT_RANGES.MIN} до ${PERCENT_RANGES.MAX}`);
  }

  if (fromPercent > toPercent) {
    errors.push('"От (%)" не может быть больше "До (%)"');
  }

  return {
    isValid: errors.length === 0,
    errors,
    fromPercent: Number(fromPercent),
    toPercent: Number(toPercent)
  };
}

/**
 * Валидирует номер страницы
 * @param {string|number} pageNumber - Номер страницы
 * @returns {Object} Результат валидации
 */
export function validatePageNumber(pageNumber) {
  if (!pageNumber) {
    return { isValid: false, error: 'Номер страницы не может быть пустым' };
  }

  const numPage = Number(pageNumber);
  
  if (!Number.isInteger(numPage) || numPage < 1) {
    return { isValid: false, error: 'Номер страницы должен быть положительным целым числом' };
  }

  // Проверяем, что номер страницы не слишком большой
  if (numPage > Number.MAX_SAFE_INTEGER) {
    return { isValid: false, error: 'Номер страницы слишком большой' };
  }

  return { isValid: true, pageNumber: numPage };
}

/**
 * Валидирует количество записей на странице
 * @param {number} recordsPerPage - Количество записей
 * @returns {Object} Результат валидации
 */
export function validateRecordsPerPage(recordsPerPage) {
  if (!RECORDS_PER_PAGE_OPTIONS.includes(Number(recordsPerPage))) {
    return { 
      isValid: false, 
      error: `Количество записей должно быть одним из: ${RECORDS_PER_PAGE_OPTIONS.join(', ')}` 
    };
  }

  return { isValid: true, recordsPerPage: Number(recordsPerPage) };
}

/**
 * Валидирует типы адресов
 * @param {string[]} addressTypes - Массив типов адресов
 * @returns {Object} Результат валидации
 */
export function validateAddressTypes(addressTypes) {
  if (!Array.isArray(addressTypes) || addressTypes.length === 0) {
    return { isValid: false, error: 'Должен быть выбран хотя бы один тип адреса' };
  }

  const validTypes = Object.values(ADDRESS_TYPES);
  const invalidTypes = addressTypes.filter(type => !validTypes.includes(type));

  if (invalidTypes.length > 0) {
    return { 
      isValid: false, 
      error: `Неверные типы адресов: ${invalidTypes.join(', ')}` 
    };
  }

  return { isValid: true, addressTypes };
}

/**
 * Валидирует режим работы
 * @param {string} workMode - Режим работы
 * @returns {Object} Результат валидации
 */
export function validateWorkMode(workMode) {
  if (!Object.values(WORK_MODES).includes(workMode)) {
    return { 
      isValid: false, 
      error: `Неверный режим работы. Допустимые: ${Object.values(WORK_MODES).join(', ')}` 
    };
  }

  return { isValid: true, workMode };
}

/**
 * Валидирует режим сканирования
 * @param {string} scanMode - Режим сканирования
 * @returns {Object} Результат валидации
 */
export function validateScanMode(scanMode) {
  if (!Object.values(SCAN_MODES).includes(scanMode)) {
    return { 
      isValid: false, 
      error: `Неверный режим сканирования. Допустимые: ${Object.values(SCAN_MODES).join(', ')}` 
    };
  }

  return { isValid: true, scanMode };
}

/**
 * Валидирует список Bitcoin адресов
 * @param {string} addressList - Строка со списком адресов
 * @returns {Object} Результат валидации
 */
export function validateAddressList(addressList) {
  if (!addressList || typeof addressList !== 'string') {
    return { isValid: true, addresses: [], warning: 'Список адресов пуст' };
  }

  // Разделяем по различным разделителям
  const separators = ['\n', ',', ';', '\t'];
  let addresses = [addressList.trim()];
  
  for (const separator of separators) {
    const newAddresses = [];
    for (const addr of addresses) {
      newAddresses.push(...addr.split(separator));
    }
    addresses = newAddresses;
  }

  // Очищаем и фильтруем адреса
  addresses = addresses
    .map(addr => addr.trim())
    .filter(addr => addr.length > 0);

  if (addresses.length === 0) {
    return { isValid: true, addresses: [], warning: 'Список адресов пуст' };
  }

  const validAddresses = [];
  const invalidAddresses = [];

  addresses.forEach(address => {
    const validation = validateBitcoinAddress(address);
    if (validation.isValid) {
      validAddresses.push(validation.address);
    } else {
      invalidAddresses.push({ address, error: validation.error });
    }
  });

  return {
    isValid: validAddresses.length > 0,
    addresses: validAddresses,
    invalidAddresses,
    total: addresses.length,
    valid: validAddresses.length,
    invalid: invalidAddresses.length,
    warning: invalidAddresses.length > 0 ? 
      `${invalidAddresses.length} адресов имеют неверный формат` : null
  };
}

/**
 * Валидирует настройки приложения
 * @param {Object} settings - Объект настроек
 * @returns {Object} Результат валидации
 */
export function validateSettings(settings) {
  const errors = [];
  const validatedSettings = {};

  // Валидируем каждое поле настроек
  const bitRangeValidation = validateBitRange(settings.fromBit, settings.toBit);
  if (!bitRangeValidation.isValid) {
    errors.push(...bitRangeValidation.errors);
  } else {
    validatedSettings.fromBit = bitRangeValidation.fromBit;
    validatedSettings.toBit = bitRangeValidation.toBit;
  }

  const percentRangeValidation = validatePercentRange(settings.fromPercent, settings.toPercent);
  if (!percentRangeValidation.isValid) {
    errors.push(...percentRangeValidation.errors);
  } else {
    validatedSettings.fromPercent = percentRangeValidation.fromPercent;
    validatedSettings.toPercent = percentRangeValidation.toPercent;
  }

  const pageValidation = validatePageNumber(settings.currentPage);
  if (!pageValidation.isValid) {
    errors.push(pageValidation.error);
  } else {
    validatedSettings.currentPage = pageValidation.pageNumber;
  }

  const recordsValidation = validateRecordsPerPage(settings.recordsPerPage);
  if (!recordsValidation.isValid) {
    errors.push(recordsValidation.error);
  } else {
    validatedSettings.recordsPerPage = recordsValidation.recordsPerPage;
  }

  const addressTypesValidation = validateAddressTypes(settings.addressTypes);
  if (!addressTypesValidation.isValid) {
    errors.push(addressTypesValidation.error);
  } else {
    validatedSettings.addressTypes = addressTypesValidation.addressTypes;
  }

  const workModeValidation = validateWorkMode(settings.workMode);
  if (!workModeValidation.isValid) {
    errors.push(workModeValidation.error);
  } else {
    validatedSettings.workMode = workModeValidation.workMode;
  }

  const scanModeValidation = validateScanMode(settings.scanMode);
  if (!scanModeValidation.isValid) {
    errors.push(scanModeValidation.error);
  } else {
    validatedSettings.scanMode = scanModeValidation.scanMode;
  }

  return {
    isValid: errors.length === 0,
    errors,
    settings: validatedSettings
  };
}

/**
 * Санитизирует пользовательский ввод
 * @param {string} input - Пользовательский ввод
 * @param {string} type - Тип данных ('number', 'string', 'address')
 * @returns {string} Очищенный ввод
 */
export function sanitizeInput(input, type = 'string') {
  if (!input || typeof input !== 'string') {
    return '';
  }

  let sanitized = input.trim();

  switch (type) {
    case 'number':
      // Оставляем только цифры
      sanitized = sanitized.replace(/[^\d]/g, '');
      break;
    case 'hex':
      // Оставляем только hex символы
      sanitized = sanitized.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
      break;
    case 'address':
      // Удаляем пробелы и специальные символы, кроме допустимых в Bitcoin адресах
      sanitized = sanitized.replace(/[^a-zA-Z0-9]/g, '');
      break;
    case 'addressList':
      // Сохраняем разделители для списка адресов
      sanitized = sanitized.replace(/[^\w\n,;.\s]/g, '');
      break;
    default:
      // Базовая санитизация - удаляем потенциально опасные символы
      sanitized = sanitized.replace(/[<>'"&]/g, '');
  }

  return sanitized;
}

/**
 * Проверяет безопасность URL параметров
 * @param {Object} params - URL параметры
 * @returns {Object} Результат проверки
 */
export function validateUrlParams(params) {
  const safeParams = {};
  const warnings = [];

  for (const [key, value] of Object.entries(params)) {
    if (typeof value !== 'string' && typeof value !== 'number') {
      warnings.push(`Параметр ${key} имеет неверный тип`);
      continue;
    }

    const stringValue = String(value);
    
    // Проверяем длину
    if (stringValue.length > 1000) {
      warnings.push(`Параметр ${key} слишком длинный`);
      continue;
    }

    // Санитизируем значение
    const sanitized = sanitizeInput(stringValue);
    if (sanitized !== stringValue) {
      warnings.push(`Параметр ${key} содержал недопустимые символы`);
    }

    safeParams[key] = sanitized;
  }

  return {
    isValid: warnings.length === 0,
    params: safeParams,
    warnings
  };
} 