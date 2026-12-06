'use client';

import React, { useState } from 'react';
import { X, Truck, Copy, Check, Sparkles, RefreshCw, FileText, Phone, User, ShieldCheck } from 'lucide-react';

interface VehicleFormatterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function VehicleFormatterModal({ isOpen, onClose }: VehicleFormatterModalProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [parsedData, setParsedData] = useState<{
    name: string;
    cekici: string;
    dorse: string;
    tc: string;
    cep: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatData = (rawText = input) => {
    if (!rawText.trim()) return;

    let name = '';
    let cekici = '';
    let dorse = '';
    let cep = '';
    let tc = '';

    // +90 veya (90) ile başlayan numaraları doğrudan 05xx haline getir
    let workingText = rawText.replace(/(?:\+90|0090|\(90\))\s*/g, '0');

    // Parantez, nokta, virgül, tire ve iki noktaları boşluğa çevir
    workingText = workingText.replace(/[().,\-:]/g, ' ');

    // 1. TELEFON ÇIKARMA
    const phoneRegex = /(?:CEP|TEL|TLF|TELEFON)?\s*(?:NO)?\s*(?:^|[^\d])(0?\s*5(?:\s*\d){9})(?!\d)/i;
    const phoneMatch = workingText.match(phoneRegex);
    if (phoneMatch) {
      cep = phoneMatch[1].replace(/\s+/g, '');
      if (cep.length === 10) cep = '0' + cep;
      workingText = workingText.replace(phoneMatch[1], ' ');
    }

    // 2. TC KİMLİK ÇIKARMA
    const tcRegex = /(?:T\s*C|TC)?\s*(?:K[İI]ML[İI]K)?\s*(?:NO)?\s*(?:^|[^\d])([1-9](?:\s*\d){9,10})(?!\d)/i;
    const tcMatch = workingText.match(tcRegex);
    if (tcMatch) {
      tc = tcMatch[1].replace(/\s+/g, '');
      workingText = workingText.replace(tcMatch[1], ' ');
    }

    // 3. PLAKA ÇIKARMA
    const plateRegex = /(?:(ÇEKİCİ|ÇEKICI|CEKICI|DORSE|PLAKA|ARAÇ|ARAC)\s*)?(\d{2})\s*([a-zA-ZçğıöşüÇĞİÖŞÜ]{1,3})\s*(\d{2,4})(?:\s*(ÇEKİCİ|ÇEKICI|CEKICI|DORSE|PLAKA|ARAÇ|ARAC))?/ig;
    const plates: string[] = [];
    let match;

    while ((match = plateRegex.exec(workingText)) !== null) {
      const labelPrefix = match[1] ? match[1].toLocaleUpperCase('tr-TR') : null;
      const labelSuffix = match[5] ? match[5].toLocaleUpperCase('tr-TR') : null;
      const num1 = match[2];
      const letters = match[3].toLocaleUpperCase('tr-TR');
      const num2 = match[4];
      const plateStr = num1 + letters + num2;
      const label = labelPrefix || labelSuffix;

      if (label) {
        if (/ÇEKİCİ|CEKICI|ÇEKICI|PLAKA|ARAÇ|ARAC/.test(label)) {
          cekici = plateStr;
        } else if (label.includes('DORSE')) {
          dorse = plateStr;
        }
      } else {
        plates.push(plateStr);
      }
    }

    workingText = workingText.replace(plateRegex, ' ');

    if (!cekici && plates.length > 0) cekici = plates.shift()!;
    if (!dorse && plates.length > 0) dorse = plates.shift()!;

    // 4. İSİM ÇIKARMA VE BÜYÜK HARFE ÇEVİRME
    workingText = workingText.replace(/(?:ŞOFÖR|SOFOR|ŞÖFÖR|İSİM|ISIM|AD|SOYAD|PLAKA|ARAÇ|ARAC|TELEFON|TEL|TLF|CEP|TC|T\s*C|KİMLİK|KIMLIK|NO)\s*/ig, ' ');
    name = workingText.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ\s]/g, ' ').replace(/\s+/g, ' ').trim();
    name = name.toLocaleUpperCase('tr-TR');

    // 5. ÇIKTI ŞABLONU (HER SATIR SONUNDA BİR BOŞLUK)
    const outputLines: string[] = [];
    if (name) outputLines.push(name + ' ');
    if (cekici) outputLines.push(cekici + ' ');
    if (dorse) outputLines.push(dorse + ' ');
    if (tc) outputLines.push('TC:' + tc + ' ');
    if (cep) outputLines.push(cep + ' ');

    const fullOutput = outputLines.join('\n');
    setOutput(fullOutput);
    setParsedData({ name, cekici, dorse, tc, cep });

    // Panoya kopyala
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullOutput).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }).catch(() => {});
    }
  };

  const copyIndividual = (text: string, fieldName: string) => {
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 1800);
    });
  };

  const loadSample = () => {
    const sample = `Ramazan KAPUSUZ
Çekici: 34 CIA 554
Dorse: 34 VR 123
TC: 12345678901
Tel: 0532 123 45 67`;
    setInput(sample);
    formatData(sample);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden transition-colors flex flex-col max-h-[92vh]">
        {/* Başlık Alanı */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-indigo-500/10 via-sky-500/5 to-transparent shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Araç & Şoför Bilgisi Düzenleyici</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  Pratik Araç
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gelen ham metni ayıklar, tek tıkla standart şablona dönüştürüp kopyalar
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={loadSample}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Örnek Doldur</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Gövde Alanı */}
        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Sol: Gelen Ham Metin */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  <span>WhatsApp / SMS Ham Metni</span>
                </label>
                {input && (
                  <button
                    onClick={() => { setInput(''); setOutput(''); setParsedData(null); }}
                    className="text-[11px] text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    Temizle
                  </button>
                )}
              </div>
              <textarea
                rows={7}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Örnek:&#10;Ahmet Yılmaz&#10;Çekici 34 ABC 123 Dorse 34 XYZ 456&#10;TC 12345678901 Tel 0542 000 00 00"
                className="w-full p-3 text-xs sm:text-sm bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-900 transition-all resize-none outline-none font-mono text-slate-800 dark:text-slate-200"
              />
              <button
                onClick={() => formatData()}
                disabled={!input.trim()}
                className="w-full mt-3 py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:from-slate-200 disabled:to-slate-200 dark:disabled:from-slate-800 dark:disabled:to-slate-800 disabled:text-slate-400 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>⚡ Düzenle ve Kopyala</span>
              </button>
            </div>

            {/* Sağ: Düzenlenmiş Çıktı */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Standart Şablon Çıktısı</span>
                </label>
                {copied && (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 animate-pulse">
                    ✅ Panoya Kopyalandı!
                  </span>
                )}
              </div>
              <textarea
                rows={7}
                readOnly
                value={output}
                placeholder="Düzenlenen şablon burada görünecek..."
                className="w-full p-3 text-xs sm:text-sm bg-slate-900 text-emerald-400 dark:bg-black/70 border border-slate-800 rounded-2xl resize-none outline-none font-mono font-semibold"
              />
              <button
                onClick={() => {
                  if (output && navigator.clipboard) {
                    navigator.clipboard.writeText(output);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                }}
                disabled={!output}
                className="w-full mt-3 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-400 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Panoya Kopyalandı ✅' : 'Tümünü Kopyala'}</span>
              </button>
            </div>
          </div>

          {/* Ayrıştırılan Detaylar Kartları */}
          {parsedData && (
            <div className="pt-2">
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Tek Tıkla Kopyala</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {/* Şoför */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                    <User className="w-3 h-3" /> Şoför
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                    {parsedData.name || '-'}
                  </p>
                  {parsedData.name && (
                    <button
                      onClick={() => copyIndividual(parsedData.name, 'name')}
                      className="mt-2 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'name' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'name' ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                  )}
                </div>

                {/* Çekici */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Truck className="w-3 h-3" /> Çekici
                  </span>
                  <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                    {parsedData.cekici || '-'}
                  </p>
                  {parsedData.cekici && (
                    <button
                      onClick={() => copyIndividual(parsedData.cekici, 'cekici')}
                      className="mt-2 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'cekici' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'cekici' ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                  )}
                </div>

                {/* Dorse */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1">
                    <Truck className="w-3 h-3" /> Dorse
                  </span>
                  <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                    {parsedData.dorse || '-'}
                  </p>
                  {parsedData.dorse && (
                    <button
                      onClick={() => copyIndividual(parsedData.dorse, 'dorse')}
                      className="mt-2 text-[10px] font-bold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'dorse' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'dorse' ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                  )}
                </div>

                {/* TC */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between">
                  <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> TC No
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {parsedData.tc || '-'}
                  </p>
                  {parsedData.tc && (
                    <button
                      onClick={() => copyIndividual(parsedData.tc, 'tc')}
                      className="mt-2 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'tc' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'tc' ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                  )}
                </div>

                {/* Telefon */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col justify-between col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Telefon
                  </span>
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                    {parsedData.cep || '-'}
                  </p>
                  {parsedData.cep && (
                    <button
                      onClick={() => copyIndividual(parsedData.cep, 'cep')}
                      className="mt-2 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'cep' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'cep' ? 'Kopyalandı' : 'Kopyala'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Alt Kısım */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex justify-end bg-slate-50/50 dark:bg-slate-950/30 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
