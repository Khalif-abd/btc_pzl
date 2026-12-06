import * as bitcoin from 'bitcoinjs-lib';
import { ECPairFactory } from 'ecpair';
import * as ecc from 'tiny-secp256k1';
import BN from 'bn.js';
import {
  ADDRESS_TYPES,
  BITCOIN_NETWORKS,
  MAX_PRIVATE_KEY
} from './constants.js';

/**
 * Генерирует случайное BigInt в заданном диапазоне
 * @param {string|BigInt} min - Минимальное значение
 * @param {string|BigInt} max - Максимальное значение
 * @returns {BigInt} Случайное число в диапазоне [min, max]
 */
export function getRandomBigInt(min, max) {
  try {
    const minBN = new BN(min.toString());
    const maxBN = new BN(max.toString());
    const range = maxBN.sub(minBN);
    const rangeBytes = Math.ceil(range.bitLength() / 8);

    let randomValue;
    let attempts = 0;
    const maxAttempts = 100;

    do {
      // Генерируем случайные байты
      const randomBytes = crypto.getRandomValues(new Uint8Array(rangeBytes));
      randomValue = new BN(randomBytes);
      attempts++;
    } while (randomValue.gt(range) && attempts < maxAttempts);

    // Если не удалось за разумное количество попыток, используем модуло
    if (attempts >= maxAttempts) {
      randomValue = randomValue.mod(range.add(new BN(1)));
    }

    // Возвращаем результат как BigInt
    return BigInt(randomValue.add(minBN).toString());
  } catch (error) {
    console.error('Error generating random BigInt:', error);
    // Fallback к простому случайному числу
    const fallbackBig = BigInt(Math.floor(Math.random() * 1000000));
    return fallbackBig;
  }
}

// Инициализация ECPair с tiny-secp256k1
const ECPair = ECPairFactory(ecc);

/**
 * Генерирует приватный ключ из индекса страницы и позиции
 * @param {number|string} pageNumber - Номер страницы
 * @param {number} position - Позиция на странице (0-based)
 * @param {number} fromBit - Минимальный бит
 * @param {number} toBit - Максимальный бит
 * @param {number} fromPercent - Минимальный процент диапазона
 * @param {number} toPercent - Максимальный процент диапазона
 * @returns {string} Приватный ключ в HEX формате
 */
export function generatePrivateKey(pageNumber, position, fromBit, toBit, fromPercent, toPercent, recordsPerPage = 45) {
  try {
    // Простая логика как раньше - БЕЗ процентов на уровне ключей
    const minBitValue = BigInt(2) ** BigInt(fromBit - 1);
    const maxPrivateKey = BigInt("0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364140");
    const maxBitValue = toBit >= 256 ? maxPrivateKey : (BigInt(2) ** BigInt(toBit) - BigInt(1));
    
    // Проценты применяются на уровне страниц, не ключей
    const pageIndex = BigInt(pageNumber) - BigInt(1);
    const startIndex = minBitValue + (pageIndex * BigInt(recordsPerPage));
    const currentIndex = startIndex + BigInt(position);
    
    // Проверяем только общий диапазон битов
    if (currentIndex > maxBitValue) {
      // console.log(`ДИАПАЗОН БИТОВ ЗАКОНЧИЛСЯ! CurrentIndex: ${currentIndex.toString(16)}, MaxBitValue: ${maxBitValue.toString(16)}`);
      return null;
    }
    
    return currentIndex.toString(16).padStart(64, '0');
  } catch (error) {
    console.error('Error generating private key:', error);
    const randomBytes = crypto.getRandomValues(new Uint8Array(32));
    return Buffer.from(randomBytes).toString('hex');
  }
}

/**
 * Конвертирует приватный ключ из HEX в WIF формат
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @param {boolean} compressed - Сжатый ли публичный ключ
 * @returns {string} WIF формат приватного ключа
 */
export function privateKeyToWIF(privateKeyHex, compressed = true) {
  try {
    const keyPair = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed,
      network: BITCOIN_NETWORKS.MAINNET
    });
    return keyPair.toWIF();
  } catch (error) {
    console.error('Error converting to WIF:', error);
    return null;
  }
}

/**
 * Генерирует Bitcoin адрес Legacy (P2PKH)
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @param {boolean} compressed - Сжатый ли публичный ключ
 * @returns {string} Bitcoin адрес
 */
export function generateP2PKHAddress(privateKeyHex, compressed = true) {
  try {
    const keyPair = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed,
      network: BITCOIN_NETWORKS.MAINNET
    });

    const { address } = bitcoin.payments.p2pkh({
      pubkey: keyPair.publicKey,
      network: BITCOIN_NETWORKS.MAINNET
    });

    return address;
  } catch (error) {
    console.error('Error generating P2PKH address:', error);
    return null;
  }
}

/**
 * Генерирует Native SegWit адрес (Bech32)
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @returns {string} Bitcoin адрес
 */
export function generateBech32Address(privateKeyHex) {
  try {
    const keyPair = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed: true,
      network: BITCOIN_NETWORKS.MAINNET
    });

    const { address } = bitcoin.payments.p2wpkh({
      pubkey: keyPair.publicKey,
      network: BITCOIN_NETWORKS.MAINNET
    });

    return address;
  } catch (error) {
    console.error('Error generating Bech32 address:', error);
    return null;
  }
}

/**
 * Генерирует Nested SegWit адрес (P2SH)
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @returns {string} Bitcoin адрес
 */
export function generateP2SHAddress(privateKeyHex) {
  try {
    const keyPair = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed: true,
      network: BITCOIN_NETWORKS.MAINNET
    });

    const p2wpkh = bitcoin.payments.p2wpkh({
      pubkey: keyPair.publicKey,
      network: BITCOIN_NETWORKS.MAINNET
    });

    const { address } = bitcoin.payments.p2sh({
      redeem: p2wpkh,
      network: BITCOIN_NETWORKS.MAINNET
    });

    return address;
  } catch (error) {
    console.error('Error generating P2SH address:', error);
    return null;
  }
}

/**
 * Генерирует все типы адресов для приватного ключа
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @param {string[]} addressTypes - Массив типов адресов для генерации
 * @returns {Object} Объект с адресами разных типов
 */
export function generateAddresses(privateKeyHex, addressTypes) {
  const addresses = {};

  try {
    addressTypes.forEach(type => {
      switch (type) {
        case ADDRESS_TYPES.P2PKH:
          addresses[type] = generateP2PKHAddress(privateKeyHex, true);
          break;
        case ADDRESS_TYPES.P2PKH_UNCOMPRESSED:
          addresses[type] = generateP2PKHAddress(privateKeyHex, false);
          break;
        case ADDRESS_TYPES.NATIVE_SEGWIT:
          addresses[type] = generateBech32Address(privateKeyHex);
          break;
        case ADDRESS_TYPES.NESTED_SEGWIT:
          addresses[type] = generateP2SHAddress(privateKeyHex);
          break;
        default:
          console.warn(`Unknown address type: ${type}`);
      }
    });
  } catch (error) {
    console.error('Error generating addresses:', error);
  }

  return addresses;
}

/**
 * Генерирует публичные ключи из приватного ключа
 * @param {string} privateKeyHex - Приватный ключ в HEX формате
 * @returns {Object} Объект с публичными ключами
 */
export function generatePublicKeys(privateKeyHex) {
  try {
    // Сжатый публичный ключ
    const keyPairCompressed = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed: true,
      network: BITCOIN_NETWORKS.MAINNET
    });

    // Несжатый публичный ключ
    const keyPairUncompressed = ECPair.fromPrivateKey(Buffer.from(privateKeyHex, 'hex'), {
      compressed: false,
      network: BITCOIN_NETWORKS.MAINNET
    });

    // Получаем hex представления
    const compressedHex = keyPairCompressed.publicKey.toString('hex');
    const uncompressedHex = keyPairUncompressed.publicKey.toString('hex');

    // Вычисляем decimal представления
    const compressedDecimal = new BN(compressedHex, 16).toString(10);
    const uncompressedDecimal = new BN(uncompressedHex, 16).toString(10);

    return {
      compressed: {
        hex: compressedHex,
        decimal: compressedDecimal
      },
      uncompressed: {
        hex: uncompressedHex,
        decimal: uncompressedDecimal
      }
    };
  } catch (error) {
    console.error('Error generating public keys:', error);
    return {
      compressed: { hex: null, decimal: null },
      uncompressed: { hex: null, decimal: null }
    };
  }
}

/**
 * Создает полную запись адреса с приватными ключами
 * @param {number|string} pageNumber - Номер страницы
 * @param {number} position - Позиция на странице
 * @param {string[]} addressTypes - Типы адресов для генерации
 * @param {number} fromBit - Минимальный бит
 * @param {number} toBit - Максимальный бит
 * @param {number} fromPercent - Минимальный процент
 * @param {number} toPercent - Максимальный процент
 * @returns {Object} Полная запись адреса
 */
export function generateAddressRecord(pageNumber, position, addressTypes, fromBit, toBit, fromPercent, toPercent, recordsPerPage = 45) {
  try {
    const privateKeyHex = generatePrivateKey(pageNumber, position, fromBit, toBit, fromPercent, toPercent, recordsPerPage);
    
    // Если приватный ключ null (диапазон закончился), возвращаем null
    if (!privateKeyHex) {
      return null;
    }
    
    const addresses = generateAddresses(privateKeyHex, addressTypes);

    // Генерируем WIF ключи для сжатого и несжатого формата
    const wifCompressed = privateKeyToWIF(privateKeyHex, true);
    const wifUncompressed = privateKeyToWIF(privateKeyHex, false);

    // Генерируем публичные ключи
    const publicKeys = generatePublicKeys(privateKeyHex);

    // Вычисляем decimal представление
    const privateKeyDecimal = new BN(privateKeyHex, 16).toString(10);

    return {
      privateKey: {
        hex: privateKeyHex,
        wifCompressed,
        wifUncompressed,
        decimal: privateKeyDecimal
      },
      publicKey: {
        compressed: publicKeys.compressed,
        uncompressed: publicKeys.uncompressed
      },
      addresses,
      pageNumber: pageNumber.toString(),
      position,
      balance: 0,
      totalReceived: 0,
      generated: Date.now()
    };
  } catch (error) {
    console.error('Error generating address record:', error);
    return null;
  }
}

/**
 * Генерирует случайный приватный ключ в заданном диапазоне
 * @param {number} fromBit - Минимальный бит
 * @param {number} toBit - Максимальный бит
 * @param {number} fromPercent - Минимальный процент
 * @param {number} toPercent - Максимальный процент
 * @returns {string} Случайный приватный ключ в HEX
 */
export function generateRandomPrivateKey(fromBit, toBit, fromPercent, toPercent) {
  try {
    // Простая генерация без процентов (проценты применяются на уровне страниц)
    const minBitValue = BigInt(2) ** BigInt(fromBit - 1);
    const maxPrivateKey = BigInt("0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364140");
    const maxBitValue = toBit >= 256 ? maxPrivateKey : (BigInt(2) ** BigInt(toBit) - BigInt(1));
    
    const totalRange = maxBitValue - minBitValue + BigInt(1);

    // Генерируем случайное число в полном диапазоне битов
    const randomBytes = crypto.getRandomValues(new Uint8Array(32));
    const randomBig = BigInt('0x' + Buffer.from(randomBytes).toString('hex'));
    const randomValue = randomBig % totalRange;
    const privateKeyNum = minBitValue + randomValue;

    return privateKeyNum.toString(16).padStart(64, '0');
  } catch (error) {
    console.error('Error generating random private key:', error);
    const randomBytes = crypto.getRandomValues(new Uint8Array(32));
    return Buffer.from(randomBytes).toString('hex');
  }
}

/**
 * Вычисляет общее количество страниц для заданного диапазона
 * @param {number} fromBit - Минимальный бит
 * @param {number} toBit - Максимальный бит
 * @param {number} fromPercent - Минимальный процент
 * @param {number} toPercent - Максимальный процент
 * @param {number} recordsPerPage - Записей на странице
 * @returns {string} Общее количество страниц
 */
export function calculateTotalPages(fromBit, toBit, fromPercent, toPercent, recordsPerPage) {
  try {
    // Считаем общее количество страниц для всего диапазона битов
    const minBitValue = BigInt(2) ** BigInt(fromBit - 1);
    const maxPrivateKey = BigInt("0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364140");
    const maxBitValue = toBit >= 256 ? maxPrivateKey : (BigInt(2) ** BigInt(toBit) - BigInt(1));
    
    // Общий диапазон битов
    const totalRange = maxBitValue - minBitValue + BigInt(1);
    
    // Общее количество страниц (БЕЗ процентов)
    const totalPages = (totalRange + BigInt(recordsPerPage) - BigInt(1)) / BigInt(recordsPerPage);
    
    return totalPages.toString();
  } catch (error) {
    console.error('Error calculating total pages:', error);
    return '0';
  }
}

/**
 * Валидирует Bitcoin адрес
 * @param {string} address - Bitcoin адрес для валидации
 * @returns {boolean} Результат валидации
 */
export function validateBitcoinAddress(address) {
  try {
    // Пытаемся декодировать как разные типы адресов
    try {
      bitcoin.address.toOutputScript(address, BITCOIN_NETWORKS.MAINNET);
      return true;
    } catch {
      return false;
    }
  } catch (error) {
    console.error('Error validating Bitcoin address:', error);
    return false;
  }
} 