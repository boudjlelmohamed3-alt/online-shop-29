/**
 * Netlify Function: Order Handler
 * Receives POST requests from frontend and sends formatted message to Telegram Bot API
 * Environment variables required: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 */

export async function handler(event, context) {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Allow': 'POST' },
            body: JSON.stringify({ error: 'Method Not Allowed' })
        };
    }

    // Check required environment variables
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
        console.error('Missing Telegram environment variables');
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Server configuration error: Missing Telegram credentials' })
        };
    }

    let order;
    try {
        order = JSON.parse(event.body);
    } catch (parseError) {
        console.error('Invalid JSON payload:', parseError);
        return {
            statusCode: 400,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Invalid JSON payload' })
        };
    }

    // Validate required order fields
    const requiredFields = ['id', 'product', 'customer', 'wilaya', 'deliveryType'];
    for (const field of requiredFields) {
        if (!order[field]) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: `Missing required field: ${field}` })
            };
        }
    }

    // Validate commune for domicile (home delivery)
    if (order.deliveryType === 'domicile' && !order.commune) {
        return {
            statusCode: 400,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Missing required field: commune for domicile delivery' })
        };
    }

    // Format message for Telegram
    const message = formatTelegramMessage(order);

    // Send to Telegram Bot API
    try {
        const telegramResponse = await fetch(
            `https://api.telegram.org/bot${botToken}/sendMessage`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: message,
                    parse_mode: 'HTML',
                    disable_web_page_preview: true
                })
            }
        );

        const telegramData = await telegramResponse.json();

        if (!telegramResponse.ok) {
            console.error('Telegram API error:', telegramData);
            return {
                statusCode: 502,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    error: 'Failed to send notification',
                    details: telegramData.description
                })
            };
        }

        console.log('Order sent to Telegram successfully:', order.id);

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                orderId: order.id,
                messageId: telegramData.result?.message_id
            })
        };

    } catch (networkError) {
        console.error('Network error sending to Telegram:', networkError);
        return {
            statusCode: 503,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Unable to reach Telegram service' })
        };
    }
}

/**
 * Format order data into a clean Telegram message
 */
function formatTelegramMessage(order) {
    const { id, timestamp, product, quantity, customer, wilaya, wilayaName, commune, deliveryType, subtotal, shippingFee, total, pendingConfirm } = order;
    const currency = product.currency;

    const deliveryLabel = deliveryType === 'domicile' ? '🏠 للمنزل (À domicile)' : '🏢 للمكتب (Stop Desk)';
    const shippingText = pendingConfirm
        ? '💰 يُؤكّد عند الاتصال'
        : `${shippingFee.toLocaleString()} ${currency}`;
    const totalText = pendingConfirm
        ? '💰 يُؤكّد عند الاتصال'
        : `${total.toLocaleString()} ${currency}`;

    // Format date in Arabic locale
    const orderDate = new Date(timestamp).toLocaleString('ar-DZ', {
        timeZone: 'Africa/Algiers',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    // Build delivery location text with commune for domicile (home delivery)
    let deliveryLocation = `📍 <b>الولاية:</b> ${wilayaName} (${wilaya})`;
    if (deliveryType === 'domicile' && commune) {
        deliveryLocation = `📍 <b>الولاية:</b> ${wilayaName} (${wilaya})\n📍 <b>البلدية:</b> ${commune}`;
    }

    return `
<b>🛍️ طلب جديد - ${id}</b>
📅 <b>التاريخ:</b> ${orderDate}

📦 <b>المنتج:</b> ${product.name}
🏷️ <b>الفئة:</b> ${product.category}
🔢 <b>الكمية:</b> ${quantity}
💵 <b>سعر الوحدة:</b> ${product.price.toLocaleString()} ${product.currency}
💵 <b>المجموع:</b> ${subtotal.toLocaleString()} ${product.currency}

🚚 <b>التوصيل:</b> ${deliveryLabel}
${deliveryLocation}
${shippingText}

💰 <b>Prix total:</b> ${totalText}

👤 <b>العميل:</b> ${customer.firstName} ${customer.lastName}
📞 <b>الهاتف:</b> ${customer.phone}

---
<i>Online Shop 29 - Boutique en ligne</i>
    `.trim();
}