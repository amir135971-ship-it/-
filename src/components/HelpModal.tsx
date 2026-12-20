import { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Keyboard,
  Monitor,
  MousePointerClick,
  X,
  Zap,
} from 'lucide-react';
import { LightingPreset } from '../circuit/types';

type HelpTab = 'howto' | 'circuits' | 'colors' | 'windows';

interface HelpModalProps {
  open: boolean;
  lightingPreset: LightingPreset;
  onClose: () => void;
}

const ELECTRON_COMMANDS = `npm install
npm install --save-dev electron electron-builder
npm run build
npx electron-builder --win --config electron-builder.json`;

export function HelpModal({ open, lightingPreset, onClose }: HelpModalProps) {
  const [tab, setTab] = useState<HelpTab>('howto');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const dark = lightingPreset === 'evening';
  const surfaceCls = dark
    ? 'bg-[#111827] border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';
  const muted = dark ? 'text-slate-400' : 'text-slate-600';
  const subtleBox = dark
    ? 'bg-slate-800/70 border-slate-700'
    : 'bg-slate-50 border-slate-200';
  const segBg = dark ? 'bg-slate-800' : 'bg-slate-100';
  const activeTabCls = dark ? 'bg-slate-700 text-amber-300 shadow-sm' : 'bg-white text-amber-800 shadow-sm';
  const inactiveTabCls = dark
    ? 'text-slate-300 hover:text-white'
    : 'text-slate-600 hover:text-slate-900';

  const copyText = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const downloadBuildScript = () => {
    const batContent = [
      '@echo off',
      'chcp 65001 >nul',
      'echo === Building Windows EXE for Lighting Switch Lab ===',
      'call npm install',
      'call npm install --save-dev electron electron-builder',
      'call npm run build',
      'call npx electron-builder --win --config electron-builder.json',
      'echo.',
      'echo Done! Check the "release" folder for your Setup .exe installer.',
      'pause',
    ].join('\r\n');
    const blob = new Blob([batContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-windows-exe.bat';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const tabs: { id: HelpTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'howto', label: 'راهنمای کار', icon: MousePointerClick },
    { id: 'circuits', label: 'معرفی مدارها', icon: Zap },
    { id: 'colors', label: 'رنگ سیم و میانبر', icon: Keyboard },
    { id: 'windows', label: 'نسخه ویندوز (EXE)', icon: Monitor },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-2xl max-h-[86vh] flex flex-col rounded-xl border shadow-2xl overflow-hidden ${surfaceCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 px-5 py-3.5 border-b ${
            dark ? 'border-slate-700' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-600" />
            <h2 id="help-modal-title" className="text-base font-bold">
              راهنمای آزمایشگاه مدارهای روشنایی
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن راهنما"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              dark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className={`px-5 py-2.5 border-b overflow-x-auto ${
            dark ? 'border-slate-700/80' : 'border-slate-200'
          }`}
        >
          <div className={`inline-flex items-center gap-1 p-1 rounded-lg ${segBg}`}>
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? activeTabCls : inactiveTabCls
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-sm leading-7">
          {tab === 'howto' && (
            <>
              <p className={muted}>
                در این شبیه‌ساز می‌توانید سه مدار پرکاربرد روشنایی را هم به‌صورت{' '}
                <strong className={dark ? 'text-slate-100' : 'text-slate-900'}>مدل سه‌بعدی</strong>{' '}
                و هم به‌صورت{' '}
                <strong className={dark ? 'text-slate-100' : 'text-slate-900'}>نقشه شماتیک ۲ بعدی</strong>{' '}
                بسازید، سیم‌کشی کنید و عملکرد واقعی آن‌ها را ببینید.
              </p>

              <div className="space-y-2.5">
                {[
                  {
                    n: '۱',
                    title: 'انتخاب نوع مدار',
                    desc: 'از نوار پایین، یکی از مدارهای «یک پل»، «دوپل» یا «تبدیل» را انتخاب کنید. تغییرات هر مدار به‌طور مستقل ذخیره می‌شود.',
                  },
                  {
                    n: '۲',
                    title: 'حالت کلیدزنی (Simulate)',
                    desc: 'روی کلید مینیاتوری (فیوز) یا روی کلیدهای روی برد کلیک کنید تا جریان الکتریکی و روشن/خاموش شدن لامپ‌ها را ببینید.',
                  },
                  {
                    n: '۳',
                    title: 'چیدمان و جابه‌جایی قطعات روی برد',
                    desc: 'حالت «چیدمان» را بزنید. می‌توانید از «برد خالی» شروع کنید یا هر قطعه را انتخاب کرده و روی جایگاه‌های A تا D قرار دهید و جابه‌جا کنید.',
                  },
                  {
                    n: '۴',
                    title: 'سیم‌کشی دستی یا خودکار',
                    desc: 'در حالت «سیم‌کشی دستی»، روی ترمینال مبدأ و سپس ترمینال مقصد کلیک کنید تا سیم وصل شود. برای قطع کردن سیم نیز روی خود آن کلیک کنید.',
                  },
                  {
                    n: '۵',
                    title: 'نمای برش داخلی و نور شب',
                    desc: 'با لغزنده «نمای برش داخلی» قاب کلیدها و حباب لامپ باز می‌شوند تا حرکت تیغه مسی داخلی و رشته تنگستن را بررسی کنید.',
                  },
                ].map((step) => (
                  <div
                    key={step.n}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${subtleBox}`}
                  >
                    <span className="w-6 h-6 rounded-md bg-amber-700 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {step.n}
                    </span>
                    <div>
                      <div className="text-sm font-semibold">{step.title}</div>
                      <p className={`text-xs leading-6 mt-0.5 ${muted}`}>{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'circuits' && (
            <div className="space-y-3">
              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="font-bold text-sm">۰۱. مدار کلید یک پل</h3>
                <p className={`text-xs leading-6 mt-1 ${muted}`}>
                  ساده‌ترین مدار روشنایی برای کنترل یک لامپ از یک نقطه. سیم فاز (L) وارد کلید یک پل
                  می‌شود و پس از عبور از تیغه کلید (ترمینال 1) به لامپ می‌رود؛ نول (N) نیز مستقیم به
                  لامپ وصل می‌شود.
                </p>
              </div>

              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="font-bold text-sm">۰۲. مدار کلید دوپل</h3>
                <p className={`text-xs leading-6 mt-1 ${muted}`}>
                  دارای دو شاسی مستقل و یک ورودی فاز مشترک (L) است. با خروجی پل ۱ و پل ۲ می‌توانید
                  دو لامپ یا دو گروه روشنایی را جداگانه از یک مکان کنترل کنید. نول بین دو لامپ به‌صورت
                  مشترک (موازی) بسته می‌شود.
                </p>
              </div>

              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="font-bold text-sm">۰۳. مدار کلید تبدیل</h3>
                <p className={`text-xs leading-6 mt-1 ${muted}`}>
                  مناسب راهروها و راه‌پله‌ها برای کنترل یک لامپ از دو نقطه مختلف. از دو کلید سه
                  ترمیناله (COM, L1, L2) استفاده می‌شود که با دو سیم رابط (L1 و L2) به هم وصل هستند.
                  تغییر وضعیت هر یک از کلیدها، حالت لامپ را معکوس می‌کند.
                </p>
              </div>

              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="font-bold text-sm">تشخیص اتصال کوتاه</h3>
                <p className={`text-xs leading-6 mt-1 ${muted}`}>
                  اگر در سیم‌کشی دستی، فاز (L) را بدون عبور از لامپ مستقیماً به نول (N) متصل کنید،
                  سیستم به‌طور خودکار خطای «اتصال کوتاه» را با رنگ قرمز و هشدار صوتی اعلام می‌کند.
                </p>
              </div>
            </div>
          )}

          {tab === 'colors' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold mb-2">راهنمای رنگ سیم‌ها</h3>
                <div className={`rounded-lg border divide-y ${subtleBox} ${dark ? 'divide-slate-700' : 'divide-slate-200'}`}>
                  {[
                    { color: '#dc2626', code: 'L', name: 'سیم فاز (قرمز)', desc: 'ورودی برق ۲۲۰ ولت از فیوز به کلید' },
                    { color: '#d97706', code: 'L1 / 1', name: 'سیم رابط ۱ یا پل ۱ (نارنجی)', desc: 'مسیر اول بین کلیدها یا خروجی لامپ ۱' },
                    { color: '#7c3aed', code: 'L2 / 2', name: 'سیم رابط ۲ یا پل ۲ (بنفش)', desc: 'مسیر دوم بین کلیدها یا خروجی لامپ ۲' },
                    { color: '#ca8a04', code: 'RET', name: 'سیم برگشت لامپ (زرد)', desc: 'خروجی مشترک کلید تبدیل/یک‌پل به سرپیچ' },
                    { color: '#2563eb', code: 'N', name: 'سیم نول (آبی)', desc: 'مسیر برگشت جریان از لامپ به منبع تغذیه' },
                  ].map((item) => (
                    <div key={item.code} className="flex items-center justify-between gap-3 px-3.5 py-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs font-semibold whitespace-nowrap">{item.name}</span>
                      </div>
                      <span className={`text-xs truncate ${muted}`}>{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold mb-2">کلیدهای میانبر و کنترل دوربین</h3>
                <div className={`rounded-lg border divide-y ${subtleBox} ${dark ? 'divide-slate-700' : 'divide-slate-200'}`}>
                  {[
                    { key: 'H', desc: 'بستن یا باز کردن نوار ابزار پایین' },
                    { key: 'F1', desc: 'باز کردن یا بستن پنجره راهنما' },
                    { key: 'Esc', desc: 'لغو انتخاب ترمینال یا قطعه فعال' },
                    { key: 'کشیدن ماوس', desc: 'چرخش سه‌بعدی دور میز کار' },
                    { key: 'اسکرول ماوس', desc: 'بزرگ‌نمایی و کوچک‌نمایی صحنه' },
                  ].map((row) => (
                    <div key={row.key} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                      <span className={muted}>{row.desc}</span>
                      <kbd
                        className={`font-mono-tech px-2 py-0.5 rounded border text-[11px] ${
                          dark
                            ? 'bg-slate-900 border-slate-600 text-slate-200'
                            : 'bg-white border-slate-300 text-slate-800'
                        }`}
                      >
                        {row.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'windows' && (
            <div className="space-y-3.5">
              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <p className={`text-xs leading-6 ${muted}`}>
                  ساخت مستقیم فایل اجرایی <span className="font-mono-tech">.exe</span> در محیط وب
                  امکان‌پذیر نیست؛ اما دو روش آماده و ساده برای استفاده از این برنامه روی ویندوز در
                  اختیار شماست:
                </p>
              </div>

              {/* Method 1: Instant standalone desktop app via Edge/Chrome */}
              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="text-sm font-bold">روش ۱ (سریع‌ترین): نصب به‌عنوان برنامه مستقل ویندوز</h3>
                <ol className={`list-decimal list-inside text-xs leading-6 mt-1.5 space-y-1 ${muted}`}>
                  <li>این برنامه را در مرورگر Microsoft Edge یا Google Chrome باز کنید.</li>
                  <li>روی منوی سه‌نقطه بالا کلیک کرده و گزینه <strong>Apps</strong> را بزنید.</li>
                  <li>گزینه <strong>Install this site as an app</strong> را انتخاب کنید.</li>
                  <li>برنامه با آیکون و پنجره مستقل (بدون نوار مرورگر) در دسکتاپ و منوی استارت ویندوز ایجاد می‌شود.</li>
                </ol>
              </div>

              {/* Method 2: Automated GitHub Actions build */}
              <div className={`p-3.5 rounded-lg border ${subtleBox}`}>
                <h3 className="text-sm font-bold">روش ۲: ساخت خودکار فایل نصبی EXE بدون نصب ابزار روی سیستم</h3>
                <p className={`text-xs leading-6 mt-1 ${muted}`}>
                  فایل گردش کار <span className="font-mono-tech">.github/workflows/build-windows-exe.yml</span> و
                  تنظیمات <span className="font-mono-tech">electron-builder.json</span> در پروژه آماده هستند.
                  اگر پروژه را به GitHub منتقل کنید، از تب <strong>Actions</strong> با اجرای{' '}
                  <strong>Build Windows EXE Installer</strong> فایل نصبی واقعی{' '}
                  <span className="font-mono-tech">Setup .exe</span> (همراه با میانبر دسکتاپ و منوی استارت) ساخته شده و
                  برای دانلود آماده می‌شود.
                </p>
              </div>

              {/* Method 3: Local Windows build via Electron */}
              <div className={`p-3.5 rounded-lg border ${subtleBox} space-y-2.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">روش ۳: ساخت مستقیم فایل نصبی EXE روی ویندوز</h3>
                  <button
                    type="button"
                    onClick={downloadBuildScript}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-700 text-white hover:bg-amber-800 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود اسکریپت ساخت</span>
                  </button>
                </div>
                <p className={`text-xs leading-6 ${muted}`}>
                  پس از دانلود سورس پروژه روی ویندوز (با Node.js نصب‌شده)، نیازی به ویرایش دستی هیچ فایلی نیست؛
                  فقط فایل <span className="font-mono-tech">build-windows-exe.bat</span> را کنار پروژه قرار داده و اجرا کنید
                  یا دستورات زیر را بزنید تا فایل نصبی در پوشه <span className="font-mono-tech">release</span> ساخته شود:
                </p>

                <div className="relative">
                  <pre
                    dir="ltr"
                    className={`font-mono-tech text-[11px] leading-5 p-3 rounded-lg border overflow-x-auto ${
                      dark ? 'bg-[#0b111a] border-slate-700 text-slate-200' : 'bg-slate-900 border-slate-800 text-slate-100'
                    }`}
                  >
                    {ELECTRON_COMMANDS}
                  </pre>
                  <button
                    type="button"
                    onClick={() => copyText('cmd', ELECTRON_COMMANDS)}
                    className="absolute top-2 right-2 p-1.5 rounded bg-slate-700/80 hover:bg-slate-600 text-white cursor-pointer"
                    title="کپی دستورات"
                  >
                    {copiedId === 'cmd' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-end px-5 py-3 border-t ${
            dark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-amber-700 text-white hover:bg-amber-800 transition-colors cursor-pointer"
          >
            بستن راهنما
          </button>
        </div>
      </div>
    </div>
  );
}
