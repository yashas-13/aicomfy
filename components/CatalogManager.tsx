
import React, { useState } from 'react';

export interface CatalogItem {
  id: string;
  name: string;
  category: string;
  style: string;
  description: string;
  imageUrl?: string;
}

interface CatalogManagerProps {
  catalog: CatalogItem[];
  setCatalog: React.Dispatch<React.SetStateAction<CatalogItem[]>>;
}

const CATEGORIES = [
  'Furniture',
  'Lighting',
  'Decor',
  'Surfaces',
  'Textiles',
  'Doors & Windows',
  'Art',
  'Paintings'
];

export const CatalogManager: React.FC<CatalogManagerProps> = ({ catalog, setCatalog }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const [newItem, setNewItem] = useState<Omit<CatalogItem, 'id'>>({
    name: '',
    category: 'Furniture',
    style: 'Modern',
    description: '',
    imageUrl: ''
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.description) return;
    
    const item: CatalogItem = {
      ...newItem,
      id: Math.random().toString(36).substr(2, 9)
    };
    
    setCatalog([...catalog, item]);
    setNewItem({ name: '', category: 'Furniture', style: 'Modern', description: '', imageUrl: '' });
    setIsAdding(false);
  };

  const removeItem = (id: string) => {
    setCatalog(catalog.filter(item => item.id !== id));
  };

  const filteredCatalog = selectedFilter === 'All' 
    ? catalog 
    : catalog.filter(item => item.category === selectedFilter);

  return (
    <div className="w-full space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white uppercase tracking-tighter">Product Catalog</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Manage assets for high-fidelity AI interior renders</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-xl shadow-primary-500/20 active:scale-95"
        >
          {isAdding ? 'Close Panel' : 'Register New Asset'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddItem} className="bg-white dark:bg-gray-800 p-8 rounded-[2rem] border border-gray-100 dark:border-gray-700 shadow-2xl space-y-6 animate-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Product Title</label>
              <input
                type="text"
                value={newItem.name}
                onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full p-4 border-2 border-gray-100 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-gray-900 focus:border-primary-500 focus:outline-none transition-all"
                placeholder="e.g. Cloud Modular Sofa"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Asset Category</label>
              <select
                value={newItem.category}
                onChange={e => setNewItem({ ...newItem, category: e.target.value })}
                className="w-full p-4 border-2 border-gray-100 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-gray-900 focus:border-primary-500 focus:outline-none transition-all"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Design Style Tag</label>
              <input
                type="text"
                value={newItem.style}
                onChange={e => setNewItem({ ...newItem, style: e.target.value })}
                className="w-full p-4 border-2 border-gray-100 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-gray-900 focus:border-primary-500 focus:outline-none transition-all"
                placeholder="e.g. Scandinavian, Mid-Century"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Reference Image Link</label>
              <input
                type="url"
                value={newItem.imageUrl}
                onChange={e => setNewItem({ ...newItem, imageUrl: e.target.value })}
                className="w-full p-4 border-2 border-gray-100 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-gray-900 focus:border-primary-500 focus:outline-none transition-all"
                placeholder="https://images.unsplash.com/..."
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">AI Vision Guidance (Description)</label>
            <textarea
              value={newItem.description}
              onChange={e => setNewItem({ ...newItem, description: e.target.value })}
              className="w-full p-4 border-2 border-gray-100 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-gray-900 focus:border-primary-500 focus:outline-none transition-all"
              rows={3}
              placeholder="Tell the AI about materials, textures, and specific visual details..."
              required
            />
          </div>
          <button type="submit" className="w-full bg-primary-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-primary-700 shadow-xl shadow-primary-500/20 transition-all active:scale-[0.98]">
            Commit Asset to Inventory
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-3 pb-6 border-b border-gray-100 dark:border-gray-800">
        <button
          onClick={() => setSelectedFilter('All')}
          className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-full border-2 transition-all ${selectedFilter === 'All' ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-500/30' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-400 hover:border-primary-400'}`}
        >
          All Assets
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedFilter(cat)}
            className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-full border-2 transition-all ${selectedFilter === cat ? 'bg-primary-600 border-primary-600 text-white shadow-lg shadow-primary-500/30' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-400 hover:border-primary-400'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCatalog.map(item => (
          <div key={item.id} className="bg-white dark:bg-gray-800 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-2xl transition-all duration-500 relative group overflow-hidden flex flex-col">
            {/* Delete Action */}
            <button 
              onClick={() => removeItem(item.id)}
              className="absolute top-4 right-4 p-3 bg-white/95 dark:bg-black/60 backdrop-blur-md text-gray-400 hover:text-red-500 rounded-full transition-all opacity-0 group-hover:opacity-100 z-20 shadow-xl scale-75 group-hover:scale-100"
              title="Delete item"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>

            {/* Image Preview */}
            {item.imageUrl && (
              <div className="h-64 w-full overflow-hidden bg-gray-100 dark:bg-gray-900 border-b border-gray-50 dark:border-gray-700 relative">
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-in-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
              </div>
            )}

            <div className="p-8 flex-grow flex flex-col">
              {/* Badges Row */}
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary-600 bg-primary-50 dark:bg-primary-900/40 px-3 py-1.5 rounded-full border border-primary-100 dark:border-primary-800 shadow-sm">
                  {item.category}
                </span>
                <div className="group/style relative inline-flex">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 dark:bg-amber-900/40 px-3 py-1.5 rounded-full border border-amber-200 dark:border-amber-800 cursor-help shadow-sm hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors">
                    <span className="opacity-60 mr-1.5">◆</span>{item.style}
                  </span>
                  {/* Tooltip for Style */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-48 p-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[10px] font-bold rounded-xl opacity-0 invisible group-hover/style:opacity-100 group-hover/style:visible transition-all duration-300 z-30 shadow-2xl pointer-events-none">
                    <p className="uppercase tracking-tighter mb-1 border-b border-white/10 dark:border-gray-100 pb-1">Style Insight</p>
                    <p className="font-normal normal-case leading-relaxed">This asset dictates the aesthetic signature for the AI generation engine.</p>
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900 dark:border-t-white" />
                  </div>
                </div>
              </div>
              
              <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight mb-6">
                {item.name}
              </h3>

              {/* Description Blueprint Section */}
              <div className="mt-auto group/desc relative overflow-hidden bg-gray-50 dark:bg-gray-900/40 border-l-4 border-primary-500 rounded-tr-2xl rounded-br-2xl p-5 transition-all hover:bg-white dark:hover:bg-gray-900 shadow-inner">
                <div className="flex justify-between items-center mb-3">
                   <div className="flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                     <p className="text-[10px] font-black text-primary-600 dark:text-primary-400 uppercase tracking-widest">Designer Prompt Blueprint</p>
                   </div>
                   <button 
                     onClick={() => navigator.clipboard.writeText(item.description)}
                     className="text-[10px] font-bold text-gray-400 hover:text-primary-600 transition-colors uppercase tracking-widest flex items-center gap-1"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                     </svg>
                     Copy
                   </button>
                </div>
                <div className="relative">
                  <span className="absolute -left-1 -top-1 text-3xl text-primary-200 dark:text-primary-900/40 font-serif opacity-30 select-none">“</span>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed italic relative z-10 pl-2">
                    {item.description}
                  </p>
                  <span className="absolute -right-1 bottom-0 text-3xl text-primary-200 dark:text-primary-900/40 font-serif opacity-30 select-none translate-y-2">”</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredCatalog.length === 0 && (
        <div className="text-center py-32 bg-gray-50 dark:bg-gray-800/20 rounded-[3rem] border-4 border-dotted border-gray-200 dark:border-gray-800">
          <div className="mb-4 text-gray-200 dark:text-gray-700">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <p className="text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest text-sm">No assets registered in this category</p>
        </div>
      )}
    </div>
  );
};
