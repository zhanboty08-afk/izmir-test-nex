import { memo, useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, FileCode2, Plus, Printer, QrCode, X } from 'lucide-react';
import { useMenuData } from '../../context/MenuDataContext';
import { copyTextToClipboard, useToast } from '../Toast';

const DEFAULT_BASE_URL = 'https://izmi-menu.vercel.app';
const DEFAULT_TABLES = ['1', '2', '3'];
const LS_BASE_URL_KEY = 'izmir-qr-base-url-v1';
const LS_TABLES_KEY = 'izmir-qr-tables-v1';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_BASE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function buildTableUrl(baseUrl: string, table: string | null): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  if (!table) return `${cleanBase}/`;
  return `${cleanBase}/?table=${encodeURIComponent(table)}`;
}

function readInitialBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(LS_BASE_URL_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_BASE_URL;
}

function readInitialTables(): string[] {
  try {
    const raw = window.localStorage.getItem(LS_TABLES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TABLES;
}

/** Генерирует готовую к печати монохромную карточку 900×1160 PNG с Q-коррекцией ошибок */
async function createBrandedQrPng(
  restaurantName: string,
  url: string,
  table: string | null,
): Promise<string> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: 660,
    margin: 2,
    errorCorrectionLevel: 'Q',
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  const width = 900;
  const height = 1160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrCanvas.toDataURL('image/png');

  // Белый фон карточки (максимальный контраст для камер)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Тонкая рамка карточки
  ctx.strokeStyle = '#E5E5E7';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Название ресторана сверху
  ctx.fillStyle = '#080808';
  ctx.textAlign = 'center';
  ctx.font = '700 58px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(restaurantName.toUpperCase(), width / 2, 128);

  // Подзаголовок
  ctx.fillStyle = '#6E6E73';
  ctx.font = '600 22px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('ЦИФРОВОЕ МЕНЮ  ·  SCAN FOR MENU', width / 2, 174);

  // QR-код по центру
  ctx.drawImage(qrCanvas, (width - 660) / 2, 224, 660, 660);

  // Чёрная капсула с номером стола внизу
  const label = table ? `СТОЛ №${table}` : 'МЕНЮ РЕСТОРАНА';
  const pillW = 420;
  const pillH = 84;
  const pillX = (width - pillW) / 2;
  const pillY = 936;
  const radius = 42;

  ctx.fillStyle = '#080808';
  ctx.beginPath();
  ctx.moveTo(pillX + radius, pillY);
  ctx.lineTo(pillX + pillW - radius, pillY);
  ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + radius);
  ctx.lineTo(pillX + pillW, pillY + pillH - radius);
  ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - radius, pillY + pillH);
  ctx.lineTo(pillX + radius, pillY + pillH);
  ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - radius);
  ctx.lineTo(pillX, pillY + radius);
  ctx.quadraticCurveTo(pillX, pillY, pillX + radius, pillY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 38px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(label, width / 2, pillY + 55);

  // Короткий URL внизу
  ctx.fillStyle = '#8E8E93';
  ctx.font = '500 22px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(url.replace(/^https?:\/\//, ''), width / 2, 1082);

  return canvas.toDataURL('image/png');
}

function triggerDownload(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface QrCardProps {
  restaurantName: string;
  baseUrl: string;
  table: string | null;
  onRemove?: () => void;
}

const QrTableCard = memo(function QrTableCard({
  restaurantName,
  baseUrl,
  table,
  onRemove,
}: QrCardProps) {
  const { showToast } = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const url = buildTableUrl(baseUrl, table);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: 440,
      margin: 2,
      errorCorrectionLevel: 'Q',
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [url]);

  const handleDownloadPng = async () => {
    const pngUrl = await createBrandedQrPng(restaurantName, url, table);
    const slug = table ? `table-${table}` : 'general';
    triggerDownload(pngUrl, `izmir-qr-${slug}.png`);
    showToast(table ? `PNG для стола №${table} скачан` : 'Общий PNG QR-код скачан');
  };

  const handleDownloadSvg = async () => {
    const svgText = await QRCode.toString(url, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'Q',
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const slug = table ? `table-${table}` : 'general';
    triggerDownload(blobUrl, `izmir-qr-${slug}.svg`);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    showToast(table ? `SVG для стола №${table} скачан` : 'Общий SVG QR-код скачан');
  };

  const handleCopyUrl = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) showToast('Ссылка скопирована');
  };

  return (
    <div className="liquid-glass relative flex flex-col items-center rounded-[22px] p-4 text-center">
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Удалить стол ${table}`}
          className="press absolute top-3 right-3 grid size-7 cursor-pointer place-items-center rounded-full border border-hairline text-subtle hover:text-ink"
        >
          <X size={13} strokeWidth={2.2} aria-hidden />
        </button>
      )}

      <p className="text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">
        {restaurantName}
      </p>
      <h3 className="mt-0.5 text-[17px] font-semibold tracking-[-0.02em] text-ink tabular">
        {table ? `Стол №${table}` : 'Общий QR (без стола)'}
      </h3>

      {/* Чисто белая подложка с чёрным QR (максимальная читаемость на камерах) */}
      <div className="mt-3 rounded-[18px] bg-white p-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.22)]">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            width={176}
            height={176}
            alt={`QR ${table ? `Стол №${table}` : 'Меню'}`}
            className="block size-[176px] rounded-[8px]"
          />
        ) : (
          <div className="grid size-[176px] place-items-center text-black/40">
            <QrCode size={32} />
          </div>
        )}
      </div>

      <p className="mt-2.5 max-w-full truncate font-mono text-[11px] text-subtle">
        {url.replace(/^https?:\/\//, '')}
      </p>

      <div className="mt-3 flex w-full items-center gap-1.5">
        <button
          type="button"
          onClick={() => void handleDownloadPng()}
          className="press inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-active-bg px-3 text-[12px] font-semibold text-active-ink"
        >
          <Download size={13} strokeWidth={2.2} aria-hidden />
          <span>PNG</span>
        </button>

        <button
          type="button"
          onClick={() => void handleDownloadSvg()}
          title="Скачать векторный SVG для типографии"
          className="press liquid-glass liquid-glass-interactive inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full px-3 text-[12px] font-medium text-ink"
        >
          <FileCode2 size={13} strokeWidth={1.9} aria-hidden />
          <span>SVG</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyUrl()}
          aria-label="Скопировать ссылку"
          title="Скопировать ссылку"
          className="press liquid-glass liquid-glass-interactive grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink"
        >
          <Copy size={13} strokeWidth={1.9} aria-hidden />
        </button>
      </div>
    </div>
  );
});

export const AdminQrTab = memo(function AdminQrTab() {
  const { settings } = useMenuData();
  const { showToast } = useToast();

  const [baseUrl, setBaseUrl] = useState<string>(readInitialBaseUrl);
  const [tables, setTables] = useState<string[]>(readInitialTables);
  const [newTableInput, setNewTableInput] = useState('');
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_BASE_URL_KEY, baseUrl);
    } catch {
      // ignore
    }
  }, [baseUrl]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_TABLES_KEY, JSON.stringify(tables));
    } catch {
      // ignore
    }
  }, [tables]);

  const handleAddTable = (event: FormEvent) => {
    event.preventDefault();
    const numericMax = tables.reduce((max, t) => {
      const n = Number.parseInt(t, 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    const nextLabel = (newTableInput.trim() || String(numericMax + 1)).slice(0, 12);
    if (tables.includes(nextLabel)) {
      showToast(`Стол №${nextLabel} уже есть в списке`);
      return;
    }
    setTables((prev) => [...prev, nextLabel]);
    setNewTableInput('');
    showToast(`Добавлен QR для стола №${nextLabel}`);
  };

  const handleRemoveTable = (table: string) => {
    setTables((prev) => prev.filter((item) => item !== table));
  };

  const handlePrintAll = async () => {
    setPrinting(true);
    try {
      const pngs = await Promise.all(
        tables.map(async (table) => ({
          table,
          src: await createBrandedQrPng(settings.name, buildTableUrl(baseUrl, table), table),
        })),
      );

      const printWin = window.open('', '_blank', 'width=900,height=1000');
      if (!printWin) {
        showToast('Разрешите всплывающие окна в браузере для печати');
        return;
      }

      // Безопасное построение DOM окна печати без document.write (защита от DOM-XSS)
      const doc = printWin.document;
      doc.open();
      doc.close();
      doc.title = `${settings.name} — QR-коды столов`;

      const styleEl = doc.createElement('style');
      styleEl.textContent = [
        '* { box-sizing: border-box; margin: 0; padding: 0; }',
        'body { background: #fff; font-family: Inter, -apple-system, sans-serif; padding: 14mm; }',
        '.grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10mm; }',
        '.card { break-inside: avoid; display: flex; justify-content: center; }',
        '.card img { width: 100%; max-width: 84mm; height: auto; display: block; }',
        '@media print { body { padding: 8mm; } }',
      ].join('\n');
      doc.head.appendChild(styleEl);

      const grid = doc.createElement('div');
      grid.className = 'grid';
      for (const item of pngs) {
        if (!item.src.startsWith('data:image/png;base64,')) continue;
        const card = doc.createElement('div');
        card.className = 'card';
        const img = doc.createElement('img');
        img.src = item.src;
        img.alt = `Стол №${item.table}`;
        card.appendChild(img);
        grid.appendChild(card);
      }
      doc.body.appendChild(grid);

      printWin.setTimeout(() => {
        printWin.focus();
        printWin.print();
      }, 150);
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Настройка домена и кнопка печати всех столов */}
      <section className="liquid-glass space-y-3 rounded-[22px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
              Статические QR-коды столов
            </h2>
            <p className="text-[11.5px] text-subtle">
              Коррекция ошибок Q (25%) · прямые ссылки без редиректов и подписок
            </p>
          </div>

          <button
            type="button"
            disabled={printing || tables.length === 0}
            onClick={() => void handlePrintAll()}
            className="press inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-active-bg px-3.5 text-[12.5px] font-semibold text-active-ink disabled:opacity-50"
          >
            <Printer size={14} strokeWidth={2.1} aria-hidden />
            <span>Печать A4 ({tables.length})</span>
          </button>
        </div>

        <label className="block">
          <span className="text-[11.5px] font-medium text-subtle">Адрес вашего сайта</span>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder={DEFAULT_BASE_URL}
            className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 font-mono text-[13px] text-ink outline-none focus:border-hairline-strong"
          />
        </label>

        {/* Добавление нового стола */}
        <form onSubmit={handleAddTable} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            maxLength={12}
            value={newTableInput}
            onChange={(e) => setNewTableInput(e.target.value)}
            placeholder="Добавить стол (напр. 4 или VIP1)..."
            className="liquid-glass h-9 min-w-0 flex-1 rounded-full px-3.5 text-[13px] text-ink outline-none placeholder:text-subtle focus:border-hairline-strong"
          />
          <button
            type="submit"
            className="press liquid-glass liquid-glass-interactive inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3.5 text-[12.5px] font-semibold text-ink"
          >
            <Plus size={14} strokeWidth={2.2} aria-hidden />
            <span>Стол</span>
          </button>
        </form>
      </section>

      {/* Сетка QR-кодов столов (по умолчанию 3 стола: №1, №2, №3) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {tables.map((table) => (
          <QrTableCard
            key={table}
            restaurantName={settings.name}
            baseUrl={baseUrl}
            table={table}
            onRemove={tables.length > 1 ? () => handleRemoveTable(table) : undefined}
          />
        ))}

        {/* Общий QR-код на весь ресторан без привязки к столу */}
        <QrTableCard restaurantName={settings.name} baseUrl={baseUrl} table={null} />
      </div>
    </div>
  );
});
