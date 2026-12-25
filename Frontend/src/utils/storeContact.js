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
  "https://www.google.com/maps/place/SHIVAFURNITURE/@12.463943,78.583395,16z/data=!4m6!3m5!1s0x3bac576ae62ff1cf:0xcc80d19d195e6252!8m2!3d12.4638202!4d78.5834215!16s%2Fg%2F11fhn6sqn3?hl=en-US&entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D";
export const storeMapEmbedUrl = import.meta.env.VITE_STORE_MAP_EMBED_URL?.trim()
  || "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d7791.572740924781!2d78.583395!3d12.463943!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bac576ae62ff1cf%3A0xcc80d19d195e6252!2sSHIVAFURNITURE!5e0!3m2!1sen!2sus!4v1798177272537!5m2!1sen!2sus";
