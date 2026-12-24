const configuredPhone = import.meta.env.VITE_STORE_PHONE?.trim();
const configuredEmail = import.meta.env.VITE_STORE_EMAIL?.trim();
const configuredAddress = import.meta.env.VITE_STORE_ADDRESS?.trim();

export const storePhone = configuredPhone || "+91 9597761661";
export const storePhoneHref = `tel:${storePhone.replace(/[^\d+]/g, "")}`;
export const storeEmail = configuredEmail || "shivafurnituress@gmail.com";
export const storeAddress = configuredAddress
  || "Thiruvannamalai Main Road, Kaligapuram, Tirupattur, Tamil Nadu 635653";

const phoneDigits = storePhone.replace(/\D/g, "");
const configuredWhatsApp = import.meta.env.VITE_WHATSAPP_NUMBER?.trim();
export const storeWhatsAppNumber = (configuredWhatsApp || (
  phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits
)).replace(/\D/g, "");

export const storeDirectionsUrl =
  `https://maps.google.com/?q=${encodeURIComponent(storeAddress)}`;
export const storeMapEmbedUrl = import.meta.env.VITE_STORE_MAP_EMBED_URL?.trim()
  || `https://www.google.com/maps?q=${encodeURIComponent(storeAddress)}&output=embed`;
