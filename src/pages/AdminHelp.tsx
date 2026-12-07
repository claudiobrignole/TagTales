import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { requestForeignTranslation } from '../utils/translate';
import { authFetch } from '../utils/apiAuthClient';
import { db } from '../firebase';
import { useI18n } from '../contexts/I18nContext';
import { Save, Loader2, Plus, Trash2, GripVertical } from 'lucide-react';
import clsx from 'clsx';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableIcebreaker({ ib, removeIcebreaker, updateIcebreaker }: { ib: any, removeIcebreaker: (id: string) => void, updateIcebreaker: (id: string, field: 'it' | 'en', value: string) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: ib.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-[#F8F6F3] p-4 rounded-[20px] border border-[#EAE3D9] relative pr-12 pl-12 group">
      <div 
        {...attributes} 
        {...listeners} 
        className="absolute left-2 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing p-2 text-[#59554E] hover:text-[#FF4F00] transition-colors"
      >
        <GripVertical className="w-5 h-5" />
      </div>
      <button
        onClick={() => removeIcebreaker(ib.id)}
        className="absolute top-4 right-4 text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">Domanda (IT)</label>
          <input
            type="text"
            value={ib.it}
            onChange={(e) => updateIcebreaker(ib.id, 'it', e.target.value)}
            className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
            placeholder="Es. Come funziona la spedizione?"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">Question (EN)</label>
          <input
            type="text"
            value={ib.en}
            onChange={(e) => updateIcebreaker(ib.id, 'en', e.target.value)}
            className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
            placeholder="E.g. How does shipping work?"
          />
        </div>
      </div>
    </div>
  );
}

export default function AdminHelp() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'public' | 'writers'>('public');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [publicData, setPublicData] = useState({
    icebreakers: [] as { id: string, it: string, en: string }[]
  });

  const [writersData, setWritersData] = useState({
    actionButtons: [] as { id: string, it: string, en: string, url: string, url_en: string }[],
    icebreakers: [] as { id: string, it: string, en: string }[]
  });
  const [manual, setManual] = useState<{ pubblico: string; interno: string } | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const pDoc = await getDoc(doc(db, 'chat_config', 'public'));
      if (pDoc.exists()) {
        const d = pDoc.data();
        setPublicData({
          icebreakers: d.icebreakers || []
        });
      }

      const wDoc = await getDoc(doc(db, 'chat_config', 'writers'));
      if (wDoc.exists()) {
        const d = wDoc.data();
        setWritersData({
          actionButtons: d.actionButtons || [],
          icebreakers: d.icebreakers || []
        });
      }
      const manualRes = await authFetch('/api/admin/manuale');
      if (manualRes.ok) setManual(await manualRes.json());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (activeTab === 'public') {
        await setDoc(doc(db, 'chat_config', 'public'), { icebreakers: publicData.icebreakers }, { merge: true });
      } else {
        await setDoc(doc(db, 'chat_config', 'writers'), { icebreakers: writersData.icebreakers, actionButtons: writersData.actionButtons }, { merge: true });
      }
      // Domande suggerite e pulsanti in francese, tedesco e spagnolo, partendo dall'inglese.
      requestForeignTranslation('chat_config', activeTab === 'public' ? 'public' : 'writers');
      alert('Configurazione salvata con successo!');
    } catch (e) {
      console.error(e);
      alert('Errore nel salvataggio');
    }
    setSaving(false);
  };

  const currentData = activeTab === 'public' ? publicData : writersData;
  const setCurrentData = activeTab === 'public' ? setPublicData : setWritersData;

  const addIcebreaker = () => {
    // @ts-ignore
    setCurrentData(prev => ({
      ...prev,
      icebreakers: [...prev.icebreakers, { id: Date.now().toString(), it: '', en: '' }]
    }));
  };

  const updateIcebreaker = (id: string, field: 'it' | 'en', value: string) => {
    // @ts-ignore
    setCurrentData(prev => ({
      ...prev,
      icebreakers: prev.icebreakers.map(ib => ib.id === id ? { ...ib, [field]: value } : ib)
    }));
  };

  const removeIcebreaker = (id: string) => {
    // @ts-ignore
    setCurrentData(prev => ({
      ...prev,
      icebreakers: prev.icebreakers.filter(ib => ib.id !== id)
    }));
  };

  const addActionButton = () => {
    setWritersData(prev => ({
      ...prev,
      actionButtons: [...prev.actionButtons, { id: Date.now().toString(), it: '', en: '', url: '', url_en: '' }]
    }));
  };

  const updateActionButton = (id: string, field: 'it' | 'en' | 'url' | 'url_en', value: string) => {
    setWritersData(prev => ({
      ...prev,
      actionButtons: prev.actionButtons.map(ab => ab.id === id ? { ...ab, [field]: value } : ab)
    }));
  };

  const removeActionButton = (id: string) => {
    setWritersData(prev => ({
      ...prev,
      actionButtons: prev.actionButtons.filter(ab => ab.id !== id)
    }));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setCurrentData(prev => {
        const oldIndex = prev.icebreakers.findIndex(ib => ib.id === active.id);
        const newIndex = prev.icebreakers.findIndex(ib => ib.id === over.id);

        return {
          ...prev,
          icebreakers: arrayMove(prev.icebreakers, oldIndex, newIndex)
        };
      });
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#FF4F00]" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl md:text-6xl font-['Shamgod'] uppercase leading-[0.8] tracking-normal text-[#121212] mb-4">
            {t('adminHelp.title', 'Gestione Assistenza AI')}
          </h1>
          <p className="font-['Karla'] text-[#121212] mt-2 text-lg">
            {t('adminHelp.subtitle', 'Le domande suggerite si modificano qui. Il manuale si aggiorna con il sito.')}
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-[#FF4F00] text-white px-6 py-3 rounded-full font-['Karla'] font-bold uppercase tracking-wider text-sm flex items-center gap-2 hover:bg-black transition-colors disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {t('adminHelp.saveChanges', 'Salva Modifiche')}
        </button>
      </div>

      <section className="bg-white p-6 rounded-[24px] border border-[#EAE3D9] space-y-6 font-['Karla']">
        <div>
          <h2 className="text-2xl font-['Shamgod'] uppercase leading-[0.8] text-[#121212] mb-2">{t('adminHelp.manualTitle', 'Manuale')}</h2>
          <p className="text-[#121212]/70 text-sm">{t('adminHelp.manualIntro', 'È lo stesso testo della chat, più le note solo per te. Si aggiorna con il sito e non si modifica da qui.')}</p>
        </div>
        {manual ? (
          <>
            <div className="min-w-0">
              <h3 className="text-xs font-bold uppercase tracking-wider mb-2">{t('adminHelp.publicPart', 'Per tutti')}</h3>
              <div className="whitespace-pre-wrap leading-relaxed text-[#121212]">{manual.pubblico}</div>
            </div>
            <div className="min-w-0 border-t border-[#EAE3D9] pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider mb-2 text-[#FF4F00]">{t('adminHelp.adminPart', 'Solo amministrazione')}</h3>
              <div className="whitespace-pre-wrap leading-relaxed text-[#121212]">{manual.interno}</div>
            </div>
          </>
        ) : (
          <p className="text-[#59554E]">{t('adminHelp.manualError', 'Il manuale non si carica. Rientra come amministratore e riprova.')}</p>
        )}
      </section>

      <div className="flex bg-white rounded-full p-1 border border-[#EAE3D9] max-w-fit">
        <button
          onClick={() => setActiveTab('public')}
          className={clsx(
            "px-6 py-2 rounded-full font-['Karla'] font-bold uppercase tracking-wider text-sm transition-colors",
            activeTab === 'public' ? "bg-[#121212] text-white" : "text-[#121212] hover:bg-[#F8F6F3]"
          )}
        >
          {t('adminHelp.publicExperience', 'Esperienza Pubblica')}
        </button>
        <button
          onClick={() => setActiveTab('writers')}
          className={clsx(
            "px-6 py-2 rounded-full font-['Karla'] font-bold uppercase tracking-wider text-sm transition-colors",
            activeTab === 'writers' ? "bg-[#121212] text-white" : "text-[#121212] hover:bg-[#F8F6F3]"
          )}
        >
          {t('adminHelp.writersExperience', 'Esperienza Writers')}
        </button>
      </div>

      <div className="bg-white p-6 rounded-[24px] border border-[#EAE3D9] space-y-6">
        {activeTab === 'writers' && (
          <div className="border-t border-[#EAE3D9] pt-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-2xl font-['Shamgod'] uppercase leading-[0.8] text-[#121212] mb-2">External Buttons (Chat Header)</h2>
                <p className="font-['Karla'] text-[#121212]/70 text-sm">
                  Buttons with custom links that appear above the chat.
                </p>
              </div>
              <button
                onClick={addActionButton}
                className="bg-[#121212] text-white px-4 py-2 rounded-full font-['Karla'] font-bold uppercase tracking-wider text-sm flex items-center gap-2 hover:bg-[#FF4F00] transition-colors"
              >
                <Plus className="w-4 h-4" /> {t('adminHelp.add', 'Aggiungi')}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {writersData.actionButtons.map((ab) => (
                <div key={ab.id} className="bg-[#F8F6F3] p-4 rounded-[20px] border border-[#EAE3D9] relative pr-12">
                  <button
                    onClick={() => removeActionButton(ab.id)}
                    className="absolute top-4 right-4 text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">{t('adminHelp.buttonTextIt', 'Testo Bottone (IT)')}</label>
                      <input
                        type="text"
                        value={ab.it}
                        onChange={(e) => updateActionButton(ab.id, 'it', e.target.value)}
                        className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
                        placeholder="Es. Vedi Contratto"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">Button Text (EN)</label>
                      <input
                        type="text"
                        value={ab.en}
                        onChange={(e) => updateActionButton(ab.id, 'en', e.target.value)}
                        className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
                        placeholder="E.g. View Contract"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">URL / Link</label>
                      <input
                        type="url"
                        value={ab.url}
                        onChange={(e) => updateActionButton(ab.id, 'url', e.target.value)}
                        className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider font-['Karla'] text-[#121212] mb-1">URL / Link (EN)</label>
                      <input
                        type="url"
                        value={ab.url_en}
                        onChange={(e) => updateActionButton(ab.id, 'url_en', e.target.value)}
                        className="w-full bg-white border border-[#EAE3D9] rounded-lg px-3 py-2 font-['Karla'] text-sm focus:border-[#FF4F00] outline-none"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-[#EAE3D9] pt-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-['Shamgod'] uppercase leading-[0.8] text-[#121212] mb-2">External Icebreakers</h2>
              <p className="font-['Karla'] text-[#121212]/70 text-sm">
                Suggested questions for the user. They will appear as external cards to be copied. ALWAYS insert both Italian and English.
              </p>
            </div>
            <button
              onClick={addIcebreaker}
              className="bg-[#121212] text-white px-4 py-2 rounded-full font-['Karla'] font-bold uppercase tracking-wider text-sm flex items-center gap-2 hover:bg-[#FF4F00] transition-colors"
            >
              <Plus className="w-4 h-4" /> {t('adminHelp.add', 'Aggiungi')}
            </button>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            {/* @ts-ignore */}
            <SortableContext items={currentData.icebreakers.map(ib => ib.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* @ts-ignore */}
                {currentData.icebreakers.map(ib => (
                  <SortableIcebreaker 
                    key={ib.id} 
                    ib={ib} 
                    removeIcebreaker={removeIcebreaker} 
                    updateIcebreaker={updateIcebreaker} 
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
}
