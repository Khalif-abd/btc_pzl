/**
 * Bitcoin Puzzle Challenge - пазлы с балансами
 * 
 * ID пазла соответствует количеству бит приватного ключа.
 * Диапазон ключей вычисляется: от 2^(id-1) до 2^id - 1
 * 
 * Источник: https://privatekeys.pw/puzzles/bitcoin-puzzle-tx
 */

export const PUZZLES = [
  // Тестовые решённые пазлы (для проверки работы сканера)
  { id: 12, address: '1DBaumZxUkM4qMQRt2LVWyFJq5kDtSZQot', balance: '0', solved: true },
  { id: 13, address: '1Pie8JkxBT6MGPz9Nvi3fsPkr2D8q3GBc1', balance: '0', solved: true },
  { id: 14, address: '1ErZWg5cFCe4Vw5BzgfzB74VNLaXEiEkhk', balance: '0', solved: true },
  { id: 15, address: '1QCbW9HWnwQWiQqVo5exhAnmfqKRrCRsvW', balance: '0', solved: true },
  { id: 16, address: '1BDyrQ6WoF8VN3g9SAS1iKZcPzFfnDVieY', balance: '0', solved: true },
  { id: 17, address: '1HduPEXZRdG26SUT5Yk83mLkPyjnZuJ7Bm', balance: '0', solved: true },
  { id: 18, address: '1GnNTmTVLZiqQfLbAdp9DVdicEnB5GoERE', balance: '0', solved: true },
  // Нерешённые пазлы с текущими балансами (BTC)
  { id: 71, address: '1PWo3JeB9jrGwfHDNpdGK54CRas7fsVzXU', balance: '7.1' },
  { id: 72, address: '1JTK7s9YVYywfm5XUH7RNhHJH1LshCaRFR', balance: '7.2' },
  { id: 73, address: '12VVRNPi4SJqUTsp6FmqDqY5sGosDtysn4', balance: '7.3' },
  { id: 74, address: '1FWGcVDK3JGzCC3WtkYetULPszMaK2Jksv', balance: '7.4' },
  { id: 76, address: '1DJh2eHFYQfACPmrvpyWc8MSTYKh7w9eRF', balance: '7.6' },
  { id: 77, address: '1Bxk4CQdqL9p22JEtDfdXMsng1XacifUtE', balance: '7.7' },
  { id: 78, address: '15qF6X51huDjqTmF9BJgxXdt1xcj46Jmhb', balance: '7.8' },
  { id: 79, address: '1ARk8HWJMn8js8tQmGUJeQHjSE7KRkn2t8', balance: '7.9' },
  { id: 81, address: '15qsCm78whspNQFydGJQk5rexzxTQopnHZ', balance: '8.1' },
  { id: 82, address: '13zYrYhhJxp6Ui1VV7pqa5WDhNWM45ARAC', balance: '8.2' },
  { id: 83, address: '14MdEb4eFcT3MVG5sPFG4jGLuHJSnt1Dk2', balance: '8.3' },
  { id: 84, address: '1CMq3SvFcVEcpLMuuH8PUcNiqsK1oicG2D', balance: '8.4' },
  { id: 86, address: '1K3x5L6G57Y494fDqBfrojD28UJv4s5JcK', balance: '8.6' },
  { id: 87, address: '1PxH3K1Shdjb7gSEoTX7UPDZ6SH4qGPrvq', balance: '8.7' },
  { id: 88, address: '16AbnZjZZipwHMkYKBSfswGWKDmXHjEpSf', balance: '8.8' },
  { id: 89, address: '19QciEHbGVNY4hrhfKXmcBBCrJSBZ6TaVt', balance: '8.9' },
  { id: 91, address: '1EzVHtmbN4fs4MiNk3ppEnKKhsmXYJ4s74', balance: '9.1' },
  { id: 92, address: '1AE8NzzgKE7Yhz7BWtAcAAxiFMbPo82NB5', balance: '9.2' },
  { id: 93, address: '17Q7tuG2JwFFU9rXVj3uZqRtioH3mx2Jad', balance: '9.3' },
  { id: 94, address: '1K6xGMUbs6ZTXBnhw1pippqwK6wjBWtNpL', balance: '9.4' },
  { id: 96, address: '15ANYzzCp5BFHcCnVFzXqyibpzgPLWaD8b', balance: '9.6' },
  { id: 97, address: '18ywPwj39nGjqBrQJSzZVq2izR12MDpDr8', balance: '9.7' },
  { id: 98, address: '1CaBVPrwUxbQYYswu32w7Mj4HR4maNoJSX', balance: '9.8' },
  { id: 99, address: '1JWnE6p6UN7ZJBN7TtcbNDoRcjFtuDWoNL', balance: '9.9' },
  { id: 101, address: '1CKCVdbDJasYmhswB6HKZHEAnNaDpK7W4n', balance: '10.1' },
  { id: 102, address: '1PXv28YxmYMaB8zxrKeZBW8dt2HK7RkRPX', balance: '10.2' },
  { id: 103, address: '1AcAmB6jmtU6AiEcXkmiNE9TNVPsj9DULf', balance: '10.3' },
  { id: 104, address: '1EQJvpsmhazYCcKX5Au6AZmZKRnzarMVZu', balance: '10.4' },
  { id: 106, address: '18KsfuHuzQaBTNLASyj15hy4LuqPUo1FNB', balance: '10.6' },
  { id: 107, address: '15EJFC5ZTs9nhsdvSUeBXjLAuYq3SWaxTc', balance: '10.7' },
  { id: 108, address: '1HB1iKUqeffnVsvQsbpC6dNi1XKbyNuqao', balance: '10.8' },
  { id: 109, address: '1GvgAXVCbA8FBjXfWiAms4ytFeJcKsoyhL', balance: '10.9' },
  { id: 111, address: '1824ZJQ7nKJ9QFTRBqn7z7dHV5EGpzUpH3', balance: '11.1' },
  { id: 112, address: '18A7NA9FTsnJxWgkoFfPAFbQzuQxpRtCos', balance: '11.2' },
  { id: 113, address: '1NeGn21dUDDeqFQ63xb2SpgUuXuBLA4WT4', balance: '11.3' },
  { id: 114, address: '174SNxfqpdMGYy5YQcfLbSTK3MRNZEePoy', balance: '11.4' },
  { id: 116, address: '1MnJ6hdhvK37VLmqcdEwqC3iFxyWH2PHUV', balance: '11.6' },
  { id: 117, address: '1KNRfGWw7Q9Rmwsc6NT5zsdvEb9M2Wkj5Z', balance: '11.7' },
  { id: 118, address: '1PJZPzvGX19a7twf5HyD2VvNiPdHLzm9F6', balance: '11.8' },
  { id: 119, address: '1GuBBhf61rnvRe4K8zu8vdQB3kHzwFqSy7', balance: '11.9' },
  { id: 121, address: '1GDSuiThEV64c166LUFC9uDcVdGjqkxKyh', balance: '12.1' },
  { id: 122, address: '1Me3ASYt5JCTAK2XaC32RMeH34PdprrfDx', balance: '12.2' },
  { id: 123, address: '1CdufMQL892A69KXgv6UNBD17ywWqYpKut', balance: '12.3' },
  { id: 124, address: '1BkkGsX9ZM6iwL3zbqs7HWBV7SvosR6m8N', balance: '12.4' },
  // Пазл 125 пропущен в оригинальном Bitcoin Puzzle Challenge
  { id: 126, address: '1AWCLZAjKbV1P7AHvaPNCKiB7ZWVDMxFiz', balance: '12.6' },
  { id: 127, address: '1G6EFyBRU86sThN3SSt3GrHu1sA7w7nzi4', balance: '12.7' },
  { id: 128, address: '1MZ2L1gFrCtkkn6DnTT2e4PFUTHw9gNwaj', balance: '12.8' },
  { id: 129, address: '1Hz3uv3nNZzBVMXLGadCucgjiCs5W9vaGz', balance: '12.9' },
  { id: 130, address: '1Fo65aKq8s8iquMt6weF1rku1moWVEd5Ua', balance: '13.0' },
  { id: 131, address: '16zRPnT8znwq42q7XeMkZUhb1bKqgRogyy', balance: '13.1' },
  { id: 132, address: '1KrU4dHE5WrW8rhWDsTRjR21r8t3dsrS3R', balance: '13.2' },
  { id: 133, address: '17uDfp5r4n441xkgLFmhNoSW1KWp6xVLD', balance: '13.3' },
  { id: 134, address: '13A3JrvXmvg5w9XGvyyR4JEJqiLz8ZySY3', balance: '13.4' },
  { id: 135, address: '16RGFo6hjq9ym6Pj7N5H7L1NR1rVPJyw2v', balance: '13.5' },
  { id: 136, address: '1UDHPdovvR985NrWSkdWQDEQ1xuRiTALq', balance: '13.6' },
  { id: 137, address: '15nf31J46iLuK1ZkTnqHo7WgN5cARFK3RA', balance: '13.7' },
  { id: 138, address: '1Ab4vzG6wEQBDNQM1B2bvUz4fqXXdFk2WT', balance: '13.8' },
  { id: 139, address: '1Fz63c775VV9fNyj25d9Xfw3YHE6sKCxbt', balance: '13.9' },
  { id: 140, address: '1QKBaU6WAeycb3DbKbLBkX7vJiaS8r42Xo', balance: '14.0' },
  { id: 141, address: '1CD91Vm97mLQvXhrnoMChhJx4TP9MaQkJo', balance: '14.1' },
  { id: 142, address: '15MnK2jXPqTMURX4xC3h4mAZxyCcaWWEDD', balance: '14.2' },
  { id: 143, address: '13N66gCzWWHEZBxhVxG18P8wyjEWF9Yoi1', balance: '14.3' },
  { id: 144, address: '1NevxKDYuDcCh1ZMMi6ftmWwGrZKC6j7Ux', balance: '14.4' },
  { id: 145, address: '19GpszRNUej5yYqxXoLnbZWKew3KdVLkXg', balance: '14.5' },
  { id: 146, address: '1M7ipcdYHey2Y5RZM34MBbpugghmjaV89P', balance: '14.6' },
  { id: 147, address: '18aNhurEAJsw6BAgtANpexk5ob1aGTwSeL', balance: '14.7' },
  { id: 148, address: '1FwZXt6EpRT7Fkndzv6K4b4DFoT4trbMrV', balance: '14.8' },
  { id: 149, address: '1CXvTzR6qv8wJ7eprzUKeWxyGcHwDYP1i2', balance: '14.9' },
  { id: 150, address: '1MUJSJYtGPVGkBCTqGspnxyHahpt5Te8jy', balance: '15.0' },
  { id: 151, address: '13Q84TNNvgcL3HJiqQPvyBb9m4hxjS3jkV', balance: '15.1' },
  { id: 152, address: '1LuUHyrQr8PKSvbcY1v1PiuGuqFjWpDumN', balance: '15.2' },
  { id: 153, address: '18192XpzzdDi2K11QVHR7td2HcPS6Qs5vg', balance: '15.3' },
  { id: 154, address: '1NgVmsCCJaKLzGyKLFJfVequnFW9ZvnMLN', balance: '15.4' },
  { id: 155, address: '1AoeP37TmHdFh8uN72fu9AqgtLrUwcv2wJ', balance: '15.5' },
  { id: 156, address: '1FTpAbQa4h8trvhQXjXnmNhqdiGBd1oraE', balance: '15.6' },
  { id: 157, address: '14JHoRAdmJg3XR4RjMDh6Wed6ft6hzbQe9', balance: '15.7' },
  { id: 158, address: '19z6waranEf8CcP8FqNgdwUe1QRxvUNKBG', balance: '15.8' },
  { id: 159, address: '14u4nA5sugaswb6SZgn5av2vuChdMnD9E5', balance: '15.9' },
  { id: 160, address: '1NBC8uXJy1GiJ6drkiZa1WuKn51ps7EPTv', balance: '16.0' },
];

/**
 * Получить пазл по ID
 */
export function getPuzzleById(id) {
  return PUZZLES.find(p => p.id === id) || null;
}

/**
 * Получить адрес пазла по ID
 */
export function getPuzzleAddress(id) {
  const puzzle = getPuzzleById(id);
  return puzzle ? puzzle.address : null;
}

/**
 * Получить баланс пазла по ID
 */
export function getPuzzleBalance(id) {
  const puzzle = getPuzzleById(id);
  return puzzle ? puzzle.balance : null;
}

/**
 * Вычислить hex-диапазон для пазла
 */
export function getPuzzleRange(id) {
  const startHex = (BigInt(2) ** BigInt(id - 1)).toString(16);
  const endHex = (BigInt(2) ** BigInt(id) - BigInt(1)).toString(16);
  return { startHex, endHex };
}

/**
 * Минимальный и максимальный ID пазлов
 */
export const PUZZLE_MIN_ID = 12;
export const PUZZLE_MAX_ID = 160;
