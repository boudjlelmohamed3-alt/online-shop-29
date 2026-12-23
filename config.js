const CONFIG = {
    shopName: "Online Shop 29",
    tagline: "Boutique en ligne et service d'achat intermédiaire",
    currency: "DZD",
    defaultPrice: 500,
    hubUrl: "https://agent-6b293505d1a3f6f5b6569264--online-shop-29.netlify.app/",
    social: {
        facebook: "https://www.facebook.com/share/1Fzoa2u72H/?mibextid=wwXIfr",
        instagram: "https://www.instagram.com/onlineshop_.29?fqnt=MXRnbDBsOWh5OXEzZA=="
    },
    // Order endpoint for backend integration (Netlify Function)
    orderEndpoint: "/.netlify/functions/order",
    // WhatsApp configuration
    whatsappNumber: "213796792097",
    whatsappDisplay: "0796792097",
    // Try ./images/logo.jpg first, then ./assets/logo.jpg with onerror fallback
    logoImage: "./images/logo.jpg",
    // QR code removed - replaced with official link section
    qrCodeMain: ""
};

export default CONFIG;