/** Pakistan's country code, used when a number is written locally (0300-1234567). */
const COUNTRY_CODE = '92';

/** "0300-1234567" / "+92 300 1234567" / "3001234567" -> "923001234567"; null if it can't be a mobile number. */
export const toWhatsAppNumber = (phone?: string | null): string | null => {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = COUNTRY_CODE + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith('3')) digits = COUNTRY_CODE + digits;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
};

/** Opens a WhatsApp chat with the message typed in (the captain still presses send). */
export const whatsAppLink = (phone: string | null | undefined, message: string): string | null => {
  const number = toWhatsAppNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
};
