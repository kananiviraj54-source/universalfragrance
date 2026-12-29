import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  MessageCircle,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  Truck
} from 'lucide-react';
import { formatINR, getPublicStoreUrl } from '../../utils/format';

function norm10(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length > 10 ? d.slice(-10) : d;
}

function toWaFullDigits(phone) {
  const p = norm10(phone);
  return p ? `91${p}` : '';
}

function formatMsgTime(isoOrSql) {
  if (!isoOrSql) return '';
  const dt = new Date(isoOrSql);
  if (Number.isNaN(dt.getTime())) return String(isoOrSql);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  }).format(dt);
}

const TEMPLATES = [
  { id: 'dispatch', label: 'Dispatch + Tracking' },
  { id: 'confirmed', label: 'Order Confirmed' },
  { id: 'invoice', label: 'GST Invoice Link' },
  { id: 'cod', label: 'COD / Payment Check' },
  { id: 'thanks', label: 'Thank You Note' }
];

export function WhatsAppUpdateTab({
  orders = [],
  customers = [],
  whatsappMessages = [],
  settings = {},
  token = '',
  onRefresh,
  onOpenInAppMessenger,
  showToast
}) {
  const [search, setSearch] = useState('');
  const [listFilter, setListFilter] = useState('all'); // all | pending | sent
  const [selectedPhone, setSelectedPhone] = useState('');
  const [selectedOrderNum, setSelectedOrderNum] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customName, setCustomName] = useState('');
  const [composeNewMode, setComposeNewMode] = useState(false);

  const [consignmentNumber, setConsignmentNumber] = useState('');
  const [templateKind, setTemplateKind] = useState('dispatch');
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);

  const partner = settings.courier_partner || 'The Professional Couriers';
  const supportPhone = settings.whatsapp_display || '+91 94292 35407';
  const trackingSite = settings.courier_tracking_url || 'https://www.tpcglobe.com/';
  const baseUrl = getPublicStoreUrl(settings);

  const threads = useMemo(() => {
    const byPhone = new Map();

    const ensureThread = (rawPhone, nameFallback = '') => {
      const p10 = norm10(rawPhone);
      if (!p10 || p10.length < 10) return null;
      if (!byPhone.has(p10)) {
        byPhone.set(p10, {
          phone10: p10,
          name: String(nameFallback || '').trim() || `Customer (${p10.slice(-4)})`,
          customerId: null,
          orders: [],
          messages: [],
          latestTs: 0,
          hasPendingUpdate: false,
          hasSentUpdate: false
        });
      }
      const t = byPhone.get(p10);
      if (nameFallback && (!t.name || t.name.startsWith('Customer ('))) {
        t.name = String(nameFallback).trim();
      }
      return t;
    };

    for (const o of orders) {
      const t = ensureThread(o.phone, o.customer_name);
      if (!t) continue;
      if (!t.customerId && o.customer_id) t.customerId = o.customer_id;
      t.orders.push(o);
      const ts = Date.parse(o.created_at || '') || 0;
      if (ts > t.latestTs) t.latestTs = ts;
      if (o.whatsapp_sent_at) t.hasSentUpdate = true;
      else if (String(o.order_status || '').toLowerCase() !== 'cancelled') t.hasPendingUpdate = true;
    }

    for (const c of customers) {
      const t = ensureThread(c.phone, c.name);
      if (!t) continue;
      t.customerId = c.id;
      const ts = Date.parse(c.last_order_at || c.created_at || '') || 0;
      if (ts > t.latestTs) t.latestTs = ts;
    }

    for (const m of whatsappMessages) {
      const t = ensureThread(m.phone, m.customer_name);
      if (!t) continue;
      t.messages.push(m);
      t.hasSentUpdate = true;
      const ts = Date.parse(m.created_at || '') || 0;
      if (ts > t.latestTs) t.latestTs = ts;
    }

    const list = Array.from(byPhone.values());
    for (const t of list) {
      t.orders.sort((a, b) => (Date.parse(b.created_at || '') || 0) - (Date.parse(a.created_at || '') || 0));
      t.messages.sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
    }
    list.sort((a, b) => b.latestTs - a.latestTs);
    return list;
  }, [orders, customers, whatsappMessages]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (listFilter === 'pending' && !t.hasPendingUpdate) return false;
      if (listFilter === 'sent' && !t.hasSentUpdate) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.phone10.includes(q) ||
        t.orders.some((o) => String(o.order_number || '').toLowerCase().includes(q))
      );
    });
  }, [threads, search, listFilter]);

  const activeThread = useMemo(() => {
    if (composeNewMode || !selectedPhone) return null;
    return threads.find((t) => t.phone10 === selectedPhone) || null;
  }, [threads, selectedPhone, composeNewMode]);

  const activeOrder = useMemo(() => {
    if (!activeThread) return null;
    if (selectedOrderNum) {
      const found = activeThread.orders.find((o) => o.order_number === selectedOrderNum);
      if (found) return found;
    }
    return activeThread.orders[0] || null;
  }, [activeThread, selectedOrderNum]);

  const buildTemplateMessage = (kind, ord, threadName, cnVal) => {
    const name = String(ord?.customer_name || threadName || customName || '').trim() || 'there';
    const orderNum = ord?.order_number || '';
    const cn = String(cnVal !== undefined ? cnVal : ord?.tracking_id || consignmentNumber || '').trim();
    const isNewAcc = Boolean(ord?.auto_created_account);
    const loginUser = ord?.email || ord?.phone || ord?.customer_code || '';

    if (kind === 'confirmed') {
      return [
        `Hi ${name}, thank you for ordering from *UNIVERSAL FRAGRANCE*! ✨`,
        orderNum ? `Your order *#${orderNum}* (${formatINR(ord?.total || 0)} · ${ord?.payment_method || 'Online'}) has been confirmed.` : '',
        ord?.upi_transaction_id ? `💳 *UPI Transaction ID:* ${ord.upi_transaction_id}` : '',
        orderNum ? `📄 *Track Status:* ${baseUrl}/track?id=${orderNum}` : '',
        orderNum ? `🧾 *GST Invoice:* ${baseUrl}/invoice/${orderNum}` : '',
        '',
        `We are hand-packing your fragrances now and will share tracking details once dispatched.`
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (kind === 'invoice') {
      return [
        `Hi ${name}, here is your official 18% GST Tax Invoice from *UNIVERSAL FRAGRANCE*:${orderNum ? ` (*#${orderNum}*)` : ''}`,
        '',
        orderNum ? `🧾 *View / Download GST Invoice:* ${baseUrl}/invoice/${orderNum}` : '',
        ord?.upi_transaction_id ? `💳 *UPI Txn ID:* ${ord.upi_transaction_id}` : '',
        ord?.total ? `💰 *Total Paid:* ${formatINR(ord.total)}` : '',
        '',
        `For assistance, reply right here on WhatsApp (${supportPhone}).`
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (kind === 'cod') {
      return [
        `Hi ${name}, warm greetings from *UNIVERSAL FRAGRANCE*!`,
        orderNum
          ? `We received your Cash on Delivery order *#${orderNum}* for *${formatINR(ord?.total || 0)}*.`
          : `Regarding your Cash on Delivery order with UNIVERSAL FRAGRANCE:`,
        `Please reply *YES* to confirm your delivery address so we can ship your parcel right away via *${partner}*.`,
        orderNum ? `📍 *Delivery City:* ${[ord?.city, ord?.state, ord?.pincode].filter(Boolean).join(', ')}` : ''
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (kind === 'thanks') {
      return [
        `Hi ${name}, thank you for choosing *UNIVERSAL FRAGRANCE*! 🌿`,
        `We hope you are loving your handcrafted fragrances.${orderNum ? ` (Order *#${orderNum}*)` : ''}`,
        `If you need any scent recommendations or refills, just reply to this chat anytime — we're always happy to help!`
      ].join('\n\n');
    }

    const lines = [
      orderNum
        ? `Hi ${name}, your UNIVERSAL FRAGRANCE order *#${orderNum}* ${
            cn ? `has been dispatched via *${ord?.courier_name || partner}*` : 'update is ready'
          }.`
        : `Hi ${name}, your UNIVERSAL FRAGRANCE parcel has been dispatched via *${partner}*.`,
      '',
      cn ? `📦 *Consignment No (C/N):* ${cn}` : '',
      cn ? `🔗 *Track here:* ${ord?.tracking_url || trackingSite}` : '',
      orderNum ? `📄 *Order Status:* ${baseUrl}/track?id=${orderNum}` : '',
      orderNum ? `🧾 *Download GST Tax Invoice:* ${baseUrl}/invoice/${orderNum}` : '',
      ord?.upi_transaction_id ? `💳 *UPI Transaction ID:* ${ord.upi_transaction_id}` : '',
      ord?.total ? `💰 *Order Total:* ${formatINR(ord.total)} (${ord.payment_method || 'Online'})` : '',
      isNewAcc
        ? [
            '',
            '🔐 *Your New Website Account (Auto-Created):*',
            `• *Username:* ${loginUser}`,
            `• *Account ID:* ${ord?.customer_code || loginUser}`,
            `• *Login here:* ${baseUrl}/login`,
            '_(Passwords stay encrypted. Sign in to view orders, download GST invoices, or set/change your password in My Account.)_'
          ].join('\n')
        : ord?.customer_code
        ? [
            '',
            `👤 *My Account & Invoices:* ${baseUrl}/login`,
            '_(Sign in anytime to download your invoice or view past orders.)_'
          ].join('\n')
        : '',
      '',
      `For any support, message us on WhatsApp at ${supportPhone}.`,
      'Thank you for shopping with UNIVERSAL FRAGRANCE.'
    ];

    return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
  };

  useEffect(() => {
    if (!composeNewMode && !selectedPhone && threads.length > 0) {
      const first = threads[0];
      const firstOrd = first.orders[0] || null;
      setSelectedPhone(first.phone10);
      setSelectedOrderNum(firstOrd?.order_number || '');
      const cn = firstOrd?.tracking_id || '';
      setConsignmentNumber(cn);
      setDraftText(buildTemplateMessage('dispatch', firstOrd, first.name, cn));
    }
  }, [threads.length]);

  const handleSelectThread = (thread) => {
    setComposeNewMode(false);
    setSelectedPhone(thread.phone10);
    const firstOrd = thread.orders[0] || null;
    setSelectedOrderNum(firstOrd?.order_number || '');
    const cn = firstOrd?.tracking_id || '';
    setConsignmentNumber(cn);
    setTemplateKind('dispatch');
    setDraftText(buildTemplateMessage('dispatch', firstOrd, thread.name, cn));
  };

  const handleChangeOrderInThread = (orderNum) => {
    setSelectedOrderNum(orderNum);
    const ord = activeThread?.orders.find((o) => o.order_number === orderNum) || null;
    const cn = ord?.tracking_id || '';
    setConsignmentNumber(cn);
    setDraftText(buildTemplateMessage(templateKind, ord, activeThread?.name, cn));
  };

  const handleApplyTemplate = (kindId) => {
    setTemplateKind(kindId);
    setDraftText(buildTemplateMessage(kindId, activeOrder, activeThread?.name || customName, consignmentNumber));
  };

  const activePhone10 = composeNewMode ? norm10(customPhone) : activeThread?.phone10 || '';
  const activeRecipientName = composeNewMode ? customName.trim() : activeThread?.name || '';

  const logMessageToBackend = async (textToSend) => {
    if (!token) return null;
    const res = await fetch('/api/admin/whatsapp-messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        customer_id: activeThread?.customerId || null,
        customer_name: activeRecipientName || 'Customer',
        phone: activePhone10,
        order_number: activeOrder?.order_number || '',
        template_kind: templateKind,
        message_text: textToSend,
        sent_via: onOpenInAppMessenger ? 'uf_desk' : 'website_admin'
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not log WhatsApp message.');
    return data;
  };

  const handleSend = async (openChatWindow = true) => {
    const cleanPhone = activePhone10;
    const msg = draftText.trim();
    if (!cleanPhone || cleanPhone.length < 10) {
      showToast('Enter a valid 10-digit WhatsApp number');
      return;
    }
    if (!msg) {
      showToast('Type or choose a message first');
      return;
    }

    setSending(true);
    try {
      await logMessageToBackend(msg);
      if (openChatWindow) {
        if (onOpenInAppMessenger) {
          onOpenInAppMessenger({
            phone: cleanPhone,
            text: msg,
            customerName: activeRecipientName,
            orderNumber: activeOrder?.order_number || ''
          });
        } else {
          const waDigits = toWaFullDigits(cleanPhone);
          window.open(
            `https://web.whatsapp.com/send?phone=${waDigits}&text=${encodeURIComponent(msg)}`,
            'uf_whatsapp_messenger',
            'noopener'
          );
        }
      }
      await onRefresh?.({ silent: true });
      showToast(
        openChatWindow
          ? onOpenInAppMessenger
            ? 'Opened chat inside UF Messenger'
            : 'Opened WhatsApp Web Messenger & logged chat'
          : 'Saved to customer chat log'
      );
    } catch (err) {
      showToast(err?.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" style={{ minHeight: 540 }}>
      <div className="lg:col-span-4 rounded-3xl border border-[#D5DEC9] bg-white flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#D5DEC9] space-y-2.5 bg-[#F7F5EF]/60">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="eyebrow">CUSTOMER MESSENGER</p>
              <h2 className="text-base font-bold text-[#1E261B]">Chats &amp; Dispatch ({threads.length})</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setComposeNewMode(true);
                setSelectedPhone('');
                setSelectedOrderNum('');
                setDraftText('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1E261B] text-[#F7F5EF] text-[11px] font-semibold cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              New Chat
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#53604E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone, or #UF..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D5DEC9] bg-white text-xs text-[#1E261B] focus:outline-none focus:border-[#E8412C]"
            />
          </div>

          <div className="flex gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Needs Update' },
              { id: 'sent', label: 'Messaged' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setListFilter(f.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                  listFilter === f.id
                    ? 'bg-[#E8412C] text-white'
                    : 'bg-white border border-[#D5DEC9] text-[#53604E]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2E7]" style={{ maxHeight: 500 }}>
          {filteredThreads.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#53604E]">
              No matching customers or orders. Click <strong>New Chat</strong> to message any number.
            </div>
          ) : (
            filteredThreads.map((t) => {
              const isSelected = !composeNewMode && t.phone10 === selectedPhone;
              const topOrd = t.orders[0];
              const lastMsg = t.messages[t.messages.length - 1];
              return (
                <button
                  key={t.phone10}
                  type="button"
                  onClick={() => handleSelectThread(t)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#E7EDE0]' : 'hover:bg-[#F7F5EF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[#1E261B] truncate">{t.name}</span>
                    {t.hasPendingUpdate ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold shrink-0">
                        Update due
                      </span>
                    ) : t.hasSentUpdate ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold shrink-0">
                        <CheckCheck className="w-3 h-3" />
                        Sent
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-[#53604E] mt-0.5 flex items-center justify-between gap-2">
                    <span>+91 {t.phone10}</span>
                    {topOrd ? <span className="font-mono">#{topOrd.order_number}</span> : null}
                  </div>
                  {lastMsg ? (
                    <div className="text-[11px] text-[#53604E] truncate mt-1">
                      💬 {lastMsg.message_text.replace(/\s+/g, ' ')}
                    </div>
                  ) : topOrd ? (
                    <div className="text-[11px] text-[#53604E] truncate mt-1">
                      {formatINR(topOrd.total)} · {topOrd.order_status}
                    </div>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-3xl border border-[#D5DEC9] bg-white flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D5DEC9] bg-[#F7F5EF]/80 flex items-center justify-between gap-3 flex-wrap">
          {composeNewMode ? (
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Customer Name"
                className="px-3 py-1.5 rounded-xl border border-[#D5DEC9] bg-white text-xs text-[#1E261B]"
              />
              <input
                type="tel"
                value={customPhone}
                onChange={(e) => setCustomPhone(e.target.value)}
                placeholder="10-digit WhatsApp number"
                className="px-3 py-1.5 rounded-xl border border-[#D5DEC9] bg-white text-xs text-[#1E261B]"
              />
            </div>
          ) : activeThread ? (
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[#1E261B]">{activeThread.name}</h3>
                <span className="text-xs font-mono text-[#53604E]">+91 {activeThread.phone10}</span>
              </div>
              <div className="text-[11px] text-[#53604E] mt-0.5">
                {onOpenInAppMessenger
                  ? `Sends inside UF Desk Live WhatsApp (${supportPhone} stays active on phone)`
                  : `Sends in dedicated WhatsApp Web tab (${supportPhone} stays active on phone)`}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#53604E]">Select any customer or click New Chat</div>
          )}

          {activeThread && activeThread.orders.length > 0 && (
            <select
              value={activeOrder?.order_number || ''}
              onChange={(e) => handleChangeOrderInThread(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#D5DEC9] bg-white text-xs text-[#1E261B] font-medium"
            >
              {activeThread.orders.map((o) => (
                <option key={o.id} value={o.order_number}>
                  Order #{o.order_number} · {formatINR(o.total)} · {o.order_status}
                </option>
              ))}
            </select>
          )}
        </div>

        <div
          className="flex-1 overflow-y-auto p-4 space-y-2.5"
          style={{
            minHeight: 190,
            maxHeight: 270,
            background: '#F7F5EF'
          }}
        >
          {activeOrder && (
            <div className="mx-auto max-w-md text-center text-[11px] px-3 py-1.5 rounded-full bg-white border border-[#D5DEC9] text-[#53604E]">
              Active Order <strong>#{activeOrder.order_number}</strong> · {formatINR(activeOrder.total)} ·{' '}
              {activeOrder.tracking_id ? `C/N ${activeOrder.tracking_id}` : 'Tracking not added yet'}
              {activeOrder.whatsapp_sent_at ? ` · Last updated ${activeOrder.whatsapp_sent_at}` : ''}
            </div>
          )}

          {activeThread && activeThread.messages.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#53604E]">
              No messages logged yet from dashboard for {activeThread.name}. Pick a quick template or type a message below.
            </div>
          ) : (
            (activeThread?.messages || []).map((m) => (
              <div key={m.id} className="flex justify-end">
                <div
                  className="max-w-[88%] rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-2xs"
                  style={{
                    background: '#E7F3DF',
                    border: '1px solid #C5DFB6',
                    color: '#1E261B'
                  }}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      {m.sent_via === 'uf_desk' ? 'UF Desk Messenger' : 'Website Admin'} · {m.template_kind || 'chat'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftText(m.message_text);
                        showToast('Loaded message into composer');
                      }}
                      className="text-[10px] underline text-[#53604E] cursor-pointer"
                    >
                      Reuse
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
                    {m.message_text}
                  </pre>
                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-[#53604E]">
                    {(m.admin_name || m.admin_code) && (
                      <>
                        <span>{m.admin_name || m.admin_code}</span>
                        <span>•</span>
                      </>
                    )}
                    <span>{formatMsgTime(m.created_at)}</span>
                    <CheckCheck className="w-3 h-3 text-emerald-700" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-[#D5DEC9] bg-white space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#53604E]">
              <Sparkles className="w-3.5 h-3.5 text-[#E8412C]" />
              Templates:
            </span>
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                  templateKind === tpl.id
                    ? 'bg-[#1E261B] text-[#F7F5EF]'
                    : 'bg-[#F7F5EF] border border-[#D5DEC9] text-[#1E261B] hover:bg-[#E7EDE0]'
                }`}
              >
                {tpl.label}
              </button>
            ))}

            {activeOrder && (
              <div className="ml-auto flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#53604E]" />
                <input
                  value={consignmentNumber}
                  onChange={(e) => {
                    const nextCn = e.target.value;
                    setConsignmentNumber(nextCn);
                    setDraftText(buildTemplateMessage(templateKind, activeOrder, activeThread?.name, nextCn));
                  }}
                  placeholder={`${partner} C/N`}
                  className="px-2.5 py-1 rounded-lg border border-[#D5DEC9] bg-[#F7F5EF] text-xs text-[#1E261B]"
                  style={{ width: 155 }}
                />
              </div>
            )}
          </div>

          <textarea
            rows={5}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Write your custom WhatsApp message or click a template above..."
            className="w-full px-3.5 py-2.5 rounded-2xl border border-[#D5DEC9] bg-[#F7F5EF] text-xs leading-relaxed text-[#1E261B] focus:outline-none focus:border-[#E8412C]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-[#53604E]">
              {onOpenInAppMessenger
                ? 'Clicking Send opens the customer chat right inside UF Desk Messenger tab.'
                : 'Clicking Send logs the message and opens it in a single reusable WhatsApp Web window.'}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!draftText) return;
                  navigator.clipboard.writeText(draftText);
                  showToast('Message copied');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D5DEC9] bg-[#F7F5EF] hover:bg-[#E7EDE0] text-xs font-semibold text-[#1E261B] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>

              {token && (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleSend(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D5DEC9] bg-white hover:bg-[#F7F5EF] text-xs font-semibold text-[#1E261B] cursor-pointer"
                  title="Record in chat timeline without opening WhatsApp Web"
                >
                  <Check className="w-3.5 h-3.5" />
                  Log Only
                </button>
              )}

              <button
                type="button"
                disabled={sending}
                onClick={() => handleSend(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
              >
                {onOpenInAppMessenger ? <Send className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
                {sending
                  ? 'Opening...'
                  : onOpenInAppMessenger
                  ? 'Send in UF Messenger'
                  : 'Send on WhatsApp Web'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
