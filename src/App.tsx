import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, 
  FileCode, 
  Settings, 
  Download, 
  Copy, 
  Plus, 
  Trash2, 
  Sparkles, 
  ChevronRight, 
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  LayoutGrid
} from 'lucide-react';
import { SitemapConfig, SitemapEntry } from './types';
import { generateSitemapXml } from './lib/sitemapUtils';
import { gasService } from './services/gasService';

export default function App() {
  const [activeTab, setActiveTab] = useState<'input' | 'ai' | 'preview'>('input');
  const [baseUrl, setBaseUrl] = useState('');
  const [urls, setUrls] = useState<string[]>(['/']);
  const [config, setConfig] = useState<SitemapConfig>({
    baseUrl: '',
    entries: [],
    defaultPriority: 0.5,
    defaultChangefreq: 'weekly',
    includeLastMod: true
  });
  const [aiDescription, setAiDescription] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [xmlOutput, setXmlOutput] = useState('');

  useEffect(() => {
    // Track IP on load (simulated or via GAS)
    const track = async () => {
      try {
        // We don't have the IP easily in client-side without a service, 
        // but we can call the GAS doGet which will see the IP from the request.
        await gasService.trackIP('client-user', 'autoGen');
      } catch (e) {
        console.error('Tracking failed', e);
      }
    };
    track();
  }, []);

  // Update config and XML whenever inputs change
  useEffect(() => {
    const entries: SitemapEntry[] = urls.map((url, index) => {
      const fullUrl = url.startsWith('http') ? url : `${baseUrl.replace(/\/$/, '')}${url.startsWith('/') ? url : '/' + url}`;
      return {
        url: fullUrl,
        priority: index === 0 ? 1.0 : config.defaultPriority,
        changefreq: config.defaultChangefreq,
        lastmod: new Date().toISOString().split('T')[0]
      };
    });

    const newConfig = { ...config, entries, baseUrl };
    setXmlOutput(generateSitemapXml(newConfig));
  }, [baseUrl, urls, config.defaultPriority, config.defaultChangefreq, config.includeLastMod]);

  const addUrl = () => setUrls([...urls, '']);
  const updateUrl = (index: number, value: string) => {
    const newUrls = [...urls];
    newUrls[index] = value;
    setUrls(newUrls);
  };
  const removeUrl = (index: number) => {
    if (urls.length > 1) {
      setUrls(urls.filter((_, i) => i !== index));
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(xmlOutput);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([xmlOutput], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateWithAi = async () => {
    if (!aiDescription) return;
    setIsGeneratingAi(true);
    
    const systemPrompt = `Kamu adalah ahli SEO dan Web Developer. Tugasmu adalah menyarankan struktur URL sitemap XML berdasarkan deskripsi website pengguna. 
    Berikan output hanya dalam format JSON array of strings (path URL saja, mulai dengan /). 
    Contoh: ["/", "/about", "/services", "/contact"]. 
    Jangan berikan teks penjelasan lain.`;
    
    const prompt = `Buatkan struktur URL untuk website dengan deskripsi berikut: ${aiDescription}`;
    
    const response = await gasService.generateAI(prompt, systemPrompt);
    
    if (response.status === 'success' && response.data) {
      try {
        // Extract JSON from response if AI adds markdown
        const jsonMatch = response.data.match(/\[.*\]/s);
        const suggestedUrls = JSON.parse(jsonMatch ? jsonMatch[0] : response.data);
        if (Array.isArray(suggestedUrls)) {
          setUrls(suggestedUrls);
          setActiveTab('input');
        }
      } catch (e) {
        console.error('Failed to parse AI response', e);
      }
    } else {
      alert(response.message || 'Gagal generate struktur AI.');
    }
    setIsGeneratingAi(false);
  };

  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchInput, setBatchInput] = useState('');

  const handleBatchImport = () => {
    const lines = batchInput.split('\n').map(l => l.trim()).filter(l => l !== '');
    if (lines.length > 0) {
      setUrls(lines);
      setIsBatchMode(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-blue-100">
      {/* Header Section */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <FileCode size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Sitemap Pro</h1>
              <p className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold">Generator XML AI</p>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center bg-gray-100 p-1 rounded-lg">
            <TabButton active={activeTab === 'input'} onClick={() => setActiveTab('input')} icon={<LayoutGrid size={16} />} label="Struktur" />
            <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon={<Sparkles size={16} />} label="AI Architect" />
            <TabButton active={activeTab === 'preview'} onClick={() => setActiveTab('preview')} icon={<FileCode size={16} />} label="Preview XML" />
          </nav>

          <div className="flex items-center gap-2">
            <button 
              onClick={handleDownload}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md active:scale-95"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Unduh XML</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-8 space-y-6">
            <AnimatePresence mode="wait">
              {activeTab === 'input' && (
                <motion.div 
                  key="input"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Globe className="text-blue-600" size={20} />
                      <h2 className="font-bold text-gray-800">Domain Utama</h2>
                    </div>
                    <div className="relative">
                      <input 
                        type="url" 
                        placeholder="https://website-anda.com"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      />
                      {!baseUrl && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 text-amber-500 text-[10px] font-bold uppercase">
                          <AlertCircle size={12} />
                          Wajib Diisi
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <LayoutGrid className="text-blue-600" size={20} />
                        <h2 className="font-bold text-gray-800">Daftar URL</h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setIsBatchMode(!isBatchMode)}
                          className={`text-xs font-bold px-3 py-1 rounded-lg transition-all ${isBatchMode ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                        >
                          Mode Batch
                        </button>
                        <button 
                          onClick={() => {
                            if(confirm('Hapus semua URL?')) setUrls(['/']);
                          }}
                          className="flex items-center gap-1 text-red-600 hover:bg-red-50 px-3 py-1 rounded-lg text-sm font-bold transition-all"
                        >
                          <Trash2 size={16} /> Bersihkan
                        </button>
                        <button 
                          onClick={() => {
                            const common = ['/', '/about', '/contact', '/services', '/blog', '/privacy-policy', '/terms-of-service'];
                            setUrls(Array.from(new Set([...urls, ...common])));
                          }}
                          className="flex items-center gap-1 text-emerald-600 hover:bg-emerald-50 px-3 py-1 rounded-lg text-sm font-bold transition-all"
                        >
                          <RefreshCw size={16} /> Temukan Umum
                        </button>
                        <button 
                          onClick={addUrl}
                          className="flex items-center gap-1 text-blue-600 hover:bg-blue-50 px-3 py-1 rounded-lg text-sm font-bold transition-all"
                        >
                          <Plus size={16} /> Tambah
                        </button>
                      </div>
                    </div>

                    {isBatchMode ? (
                      <div className="space-y-4">
                        <textarea 
                          value={batchInput}
                          onChange={(e) => setBatchInput(e.target.value)}
                          placeholder="Masukkan satu URL per baris...&#10;/&#10;/about&#10;/contact"
                          className="w-full h-48 bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
                        />
                        <button 
                          onClick={handleBatchImport}
                          className="w-full bg-blue-600 text-white py-2 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all"
                        >
                          Impor Daftar URL
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      {urls.map((url, index) => (
                        <motion.div 
                          layout
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          key={index} 
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-8 h-8 flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center text-[10px] font-bold text-gray-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                            {index + 1}
                          </div>
                          <input 
                            type="text" 
                            value={url}
                            onChange={(e) => updateUrl(index, e.target.value)}
                            placeholder="/path-halaman"
                            className="flex-grow bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                          />
                          <button 
                            onClick={() => removeUrl(index)}
                            className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                    )}
                  </section>
                </motion.div>
              )}

              {activeTab === 'ai' && (
                <motion.div 
                  key="ai"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm text-center space-y-6"
                >
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                    <Sparkles size={40} />
                  </div>
                  <div className="max-w-md mx-auto space-y-2">
                    <h2 className="text-2xl font-bold text-gray-800">AI Architect</h2>
                    <p className="text-gray-500 text-sm">Jelaskan jenis website Anda, dan AI akan menyarankan struktur URL yang optimal untuk SEO.</p>
                  </div>
                  
                  <textarea 
                    value={aiDescription}
                    onChange={(e) => setAiDescription(e.target.value)}
                    placeholder="Contoh: Saya punya website toko online sepatu yang memiliki kategori pria, wanita, anak-anak, dan blog berita fashion..."
                    className="w-full h-32 bg-gray-50 border border-gray-200 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
                  />

                  <button 
                    onClick={generateWithAi}
                    disabled={isGeneratingAi || !aiDescription}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-100 active:scale-[0.98]"
                  >
                    {isGeneratingAi ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
                    {isGeneratingAi ? 'Menganalisis Struktur...' : 'Rancang Struktur dengan AI'}
                  </button>
                </motion.div>
              )}

              {activeTab === 'preview' && (
                <motion.div 
                  key="preview"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#1E1E1E] rounded-2xl p-6 shadow-2xl relative overflow-hidden group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50" />
                        <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/50" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/50" />
                      </div>
                      <span className="text-[10px] text-gray-500 font-mono ml-2 uppercase tracking-widest">sitemap.xml</span>
                    </div>
                    <button 
                      onClick={handleCopy}
                      className="flex items-center gap-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg text-xs transition-all"
                    >
                      {copySuccess ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      {copySuccess ? 'Tersalin!' : 'Salin Kode'}
                    </button>
                  </div>
                  <pre className="text-blue-400 font-mono text-xs overflow-x-auto p-4 bg-black/30 rounded-xl leading-relaxed custom-scrollbar max-h-[500px]">
                    <code>{xmlOutput}</code>
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Settings & Info */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Settings className="text-blue-600" size={20} />
                <h2 className="font-bold text-gray-800">Pengaturan Global</h2>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Prioritas Default</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="0.1" 
                      max="1.0" 
                      step="0.1"
                      value={config.defaultPriority}
                      onChange={(e) => setConfig({ ...config, defaultPriority: parseFloat(e.target.value) })}
                      className="flex-grow accent-blue-600"
                    />
                    <span className="text-sm font-mono font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">{config.defaultPriority.toFixed(1)}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Frekuensi Perubahan</label>
                  <select 
                    value={config.defaultChangefreq}
                    onChange={(e) => setConfig({ ...config, defaultChangefreq: e.target.value as any })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  >
                    <option value="daily">Harian (Daily)</option>
                    <option value="weekly">Mingguan (Weekly)</option>
                    <option value="monthly">Bulanan (Monthly)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-2">
                    <RefreshCw size={16} className="text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">Sertakan 'lastmod'</span>
                  </div>
                  <button 
                    onClick={() => setConfig({ ...config, includeLastMod: !config.includeLastMod })}
                    className={`w-10 h-5 rounded-full transition-all relative ${config.includeLastMod ? 'bg-blue-600' : 'bg-gray-300'}`}
                  >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.includeLastMod ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              </div>
            </section>

            <section className="bg-blue-600 rounded-2xl p-6 text-white shadow-xl shadow-blue-200 relative overflow-hidden">
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-2">
                  <Info size={20} />
                  <h3 className="font-bold">Tips SEO</h3>
                </div>
                <p className="text-blue-100 text-xs leading-relaxed">
                  Sitemap XML membantu Google menemukan halaman penting di situs Anda. Pastikan URL yang disertakan adalah URL kanonik yang ingin Anda indeks.
                </p>
                <ul className="text-[10px] space-y-2 text-blue-100/80 font-medium">
                  <li className="flex items-start gap-2">
                    <ChevronRight size={12} className="mt-0.5" />
                    Gunakan HTTPS untuk semua URL.
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight size={12} className="mt-0.5" />
                    Batasi sitemap hingga 50.000 URL.
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight size={12} className="mt-0.5" />
                    Daftarkan di Google Search Console.
                  </li>
                </ul>
              </div>
              <div className="absolute -right-8 -bottom-8 opacity-10 rotate-12">
                <Globe size={160} />
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-4 py-12 border-t border-gray-200 mt-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 opacity-50 grayscale">
            <FileCode size={24} />
            <span className="font-bold tracking-tight">Sitemap Pro</span>
          </div>
          <p className="text-gray-400 text-xs font-medium">© 2026 Sitemap Pro. Dirancang untuk Web Developer Profesional.</p>
          <div className="flex gap-4">
            <a href="#" className="text-gray-400 hover:text-blue-600 transition-colors"><Globe size={18} /></a>
            <a href="#" className="text-gray-400 hover:text-blue-600 transition-colors"><FileCode size={18} /></a>
          </div>
        </div>
      </footer>

      {/* Custom Scrollbar Styles */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #E5E7EB;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #D1D5DB;
        }
      `}</style>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
        active 
          ? 'bg-white text-blue-600 shadow-sm' 
          : 'text-gray-500 hover:text-gray-800'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
