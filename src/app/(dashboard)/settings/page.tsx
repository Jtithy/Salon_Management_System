'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { t, getLocale, setLocale, formatDate } from '@/i18n';
import { Save, User, Globe, Keyboard } from 'lucide-react';

export default function SettingsPage() {
  const { toasts, addToast } = useToast();
  const [salonName, setSalonName] = useState('');
  const [businessType, setBusinessType] = useState('mens');
  const [language, setLanguage] = useState<'en' | 'bn'>('en');

  useEffect(() => {
    const saved = localStorage.getItem('gd03.salon');
    if (saved) setSalonName(saved);
    const savedLang = localStorage.getItem('gd03.lang') as 'en' | 'bn' | null;
    if (savedLang) {
      setLanguage(savedLang);
      setLocale(savedLang);
    }
  }, []);

  const handleSave = () => {
    if (!salonName.trim()) {
      addToast(t('settings.errName'), 'error');
      return;
    }
    localStorage.setItem('gd03.salon', salonName);
    localStorage.setItem('gd03.lang', language);
    setLocale(language);
    addToast(t('settings.toastSaved'));
  };

  const handleReset = () => {
    localStorage.removeItem('gd03.salon');
    localStorage.removeItem('gd03.lang');
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('settings.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.settings')}</h1>
          <p className="text-gray-500 mt-1">{t('settings.subheading')}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">{t('settings.profile')}</h2>
          <p className="text-sm text-gray-500">{t('settings.note')}</p>
        </div>
        <div className="p-4 space-y-4 max-w-md">
          <Input label={t('settings.salonName')} placeholder={t('settings.salonName')} value={salonName} onChange={e => setSalonName(e.target.value)} />
          <Select label={t('settings.mode')} value={businessType} onChange={e => setBusinessType(e.target.value)} options={[
            { value: 'mens', label: t('settings.modeMens') },
            { value: 'ladies', label: t('settings.modeLadies') },
            { value: 'unisex', label: t('settings.modeUnisex') },
          ]} />
          <Select label={t('settings.language')} value={language} onChange={e => setLanguage(e.target.value as 'en' | 'bn')} options={[
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা (Bangla)' },
          ]} />
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            {t('settings.save')}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">{t('settings.shortcuts')}</h2>
          <p className="text-sm text-gray-500">{t('settings.note')}</p>
        </div>
        <div className="p-4 space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">F1</kbd>
              <span className="text-sm text-gray-700">{t('shortcuts.f1')}</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">F2</kbd>
              <span className="text-sm text-gray-700">{t('shortcuts.f2')}</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">F3</kbd>
              <span className="text-sm text-gray-700">{t('shortcuts.f3')}</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <kbd className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">F4</kbd>
              <span className="text-sm text-gray-700">{t('shortcuts.f4')}</span>
            </div>
          </div>
        </div>
        <div className="px-4 pb-4">
          <Button variant="secondary" onClick={handleReset}>
            {t('settings.reset')}
          </Button>
        </div>
      </div>
    </div>
  );
}