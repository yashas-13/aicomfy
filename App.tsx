
import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { ImageDisplay } from './components/ImageDisplay';
import { Loader } from './components/Loader';
import { CatalogManager, CatalogItem } from './components/CatalogManager';
import { ProjectGallery, DesignProject } from './components/ProjectGallery';
import { generateFurnishedImage } from './services/geminiService';

// --- IndexedDB Utility ---
const DB_NAME = 'InteriorAI_Projects';
const STORE_NAME = 'images';

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const storeBlob = async (key: string, blob: Blob) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = resolve;
    tx.onerror = reject;
  });
};

const getBlob = async (key: string): Promise<Blob | null> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = reject;
  });
};

const deleteBlob = async (key: string) => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).delete(key);
};

// --- Helpers ---
const dataURLtoBlob = (dataurl: string): Blob => {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new Blob([u8arr], { type: mime });
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'design' | 'catalog' | 'gallery'>('design');
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<string>('Living Room');
  const [prompt, setPrompt] = useState<string>('Modern minimalist with oak wood and neutral tones');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefining, setIsRefining] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const [projects, setProjects] = useState<DesignProject[]>([]);
  const [isGalleryLoading, setIsGalleryLoading] = useState(true);

  const [catalog, setCatalog] = useState<CatalogItem[]>(() => {
    const saved = localStorage.getItem('interior_catalog');
    if (saved) return JSON.parse(saved);
    return [
      { id: 'tile-1', name: 'Carrara Marble Tile', category: 'Surfaces', style: 'Luxury', description: 'Classic white marble with subtle grey veining, high-gloss finish', imageUrl: 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&q=80&w=400' },
      { id: 'art-1', name: 'Abstract Ethereal', category: 'Paintings', style: 'Contemporary', description: 'Large canvas with blue and gold abstract strokes, creating a sense of movement', imageUrl: 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&q=80&w=400' },
      { id: 'furn-1', name: 'Cloud Sofa', category: 'Furniture', style: 'Modern', description: 'Plush white modular sofa with deep seating and soft upholstery', imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&q=80&w=400' }
    ];
  });

  const [selectedItems, setSelectedItems] = useState<CatalogItem[]>([]);

  // Load Projects on Mount (Rehydrate Blobs into URLs)
  useEffect(() => {
    const loadGallery = async () => {
      const savedMeta = localStorage.getItem('interior_projects_meta');
      if (!savedMeta) {
        setIsGalleryLoading(false);
        return;
      }

      const meta: Omit<DesignProject, 'originalImage' | 'generatedImage'>[] = JSON.parse(savedMeta);
      const fullProjects: DesignProject[] = [];

      for (const p of meta) {
        const origBlob = await getBlob(`${p.id}_orig`);
        const genBlob = await getBlob(`${p.id}_gen`);
        
        if (origBlob && genBlob) {
          fullProjects.push({
            ...p,
            originalImage: URL.createObjectURL(origBlob),
            generatedImage: URL.createObjectURL(genBlob)
          } as DesignProject);
        }
      }
      setProjects(fullProjects);
      setIsGalleryLoading(false);
    };

    loadGallery();
  }, []);

  // Save Catalog to LocalStorage
  useEffect(() => {
    localStorage.setItem('interior_catalog', JSON.stringify(catalog));
  }, [catalog]);

  // Handle Input Previews
  useEffect(() => {
    if (!originalFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(originalFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [originalFile]);

  const saveProject = async (orig: Blob, genDataUrl: string, rType: string, pStyle: string) => {
    try {
      const id = Math.random().toString(36).substr(2, 9);
      const genBlob = dataURLtoBlob(genDataUrl);
      
      // 1. Store Blobs in IndexedDB
      await storeBlob(`${id}_orig`, orig);
      await storeBlob(`${id}_gen`, genBlob);

      // 2. Create in-memory URLs for immediate UI update
      const newProject: DesignProject = {
        id,
        timestamp: Date.now(),
        roomType: rType,
        style: pStyle,
        originalImage: URL.createObjectURL(orig),
        generatedImage: URL.createObjectURL(genBlob)
      };

      const updatedProjects = [...projects, newProject];
      setProjects(updatedProjects);

      // 3. Store Metadata in LocalStorage
      const meta = updatedProjects.map(({ originalImage, generatedImage, ...rest }) => rest);
      localStorage.setItem('interior_projects_meta', JSON.stringify(meta));
    } catch (e) {
      console.error("Critical: Storage engine failure", e);
      setError("Project saved to design view but permanent storage failed.");
    }
  };

  const handleImageUpload = (file: File) => {
    setOriginalFile(file);
    setGeneratedImageUrl(null);
    setError(null);
  };

  const handleGenerate = useCallback(async () => {
    if (!originalFile) {
      setError('Please upload an image first.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedImageUrl(null);

    const itemsContext = selectedItems.length > 0 
      ? `Specifically integrate these catalog products: ${selectedItems.map(i => `${i.name} (${i.description})`).join(', ')}.`
      : 'Select high-end furniture and architectural finishes appropriate for this space.';
    
    const finalPrompt = `Room Type: ${roomType}. Style: ${prompt}. ${itemsContext}`;

    try {
      const imageUrl = await generateFurnishedImage(originalFile, finalPrompt);
      setGeneratedImageUrl(imageUrl);
      await saveProject(originalFile, imageUrl, roomType, prompt);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [originalFile, prompt, selectedItems, roomType]);

  const handleRefine = useCallback(async (refinementPrompt: string) => {
    if (!generatedImageUrl || !originalFile) return;
    setIsRefining(true);
    setError(null);
    
    try {
        const fullRefPrompt = `${prompt}. Refinement: ${refinementPrompt}`;
        const imageUrl = await generateFurnishedImage(originalFile, fullRefPrompt);
        setGeneratedImageUrl(imageUrl);
        await saveProject(originalFile, imageUrl, roomType, fullRefPrompt);
    } catch (err) {
        console.error(err);
        setError(err instanceof Error ? `Refinement failed: ${err.message}` : 'Refinement error.');
    } finally {
        setIsRefining(false);
    }
  }, [generatedImageUrl, originalFile, prompt, roomType]);

  const handleReset = () => {
    setOriginalFile(null);
    setPreviewUrl(null);
    setGeneratedImageUrl(null);
    setError(null);
    setIsLoading(false);
    setIsRefining(false);
    setSelectedItems([]);
  };

  const handleDeleteProject = async (id: string) => {
    const project = projects.find(p => p.id === id);
    if (project) {
      // Clean up browser memory
      URL.revokeObjectURL(project.originalImage);
      URL.revokeObjectURL(project.generatedImage);
    }

    // Delete binary data
    await deleteBlob(`${id}_orig`);
    await deleteBlob(`${id}_gen`);

    // Update state and metadata
    const filtered = projects.filter(p => p.id !== id);
    setProjects(filtered);
    const meta = filtered.map(({ originalImage, generatedImage, ...rest }) => rest);
    localStorage.setItem('interior_projects_meta', JSON.stringify(meta));
  };

  const handleSelectProject = (project: DesignProject) => {
    setGeneratedImageUrl(project.generatedImage);
    setPreviewUrl(project.originalImage);
    setRoomType(project.roomType);
    setPrompt(project.style);
    setActiveTab('design');
  };
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 flex flex-col items-center selection:bg-primary-100 selection:text-primary-900">
      <Header />
      
      <nav className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="flex justify-center space-x-2 sm:space-x-8 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
          {[
            { id: 'design', label: 'Design Studio' },
            { id: 'catalog', label: 'Inventory' },
            { id: 'gallery', label: isGalleryLoading ? 'Loading Gallery...' : `Gallery (${projects.length})` }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 sm:px-8 py-4 font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all duration-200 whitespace-nowrap ${activeTab === tab.id ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="w-full max-w-6xl mx-auto flex-grow flex flex-col items-center px-4 sm:px-6 lg:px-8 mb-12">
        {activeTab === 'catalog' && (
          <CatalogManager catalog={catalog} setCatalog={setCatalog} />
        )}
        {activeTab === 'gallery' && (
          <ProjectGallery 
            projects={projects} 
            onDelete={handleDeleteProject} 
            onSelect={handleSelectProject} 
          />
        )}
        {activeTab === 'design' && (
          <div className="bg-white dark:bg-gray-800 rounded-[3rem] shadow-2xl p-6 sm:p-10 w-full transition-all duration-500 border border-gray-100 dark:border-gray-700">
            {isLoading ? (
              <Loader />
            ) : (
              <>
                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 p-4 mb-6 rounded-xl flex items-center gap-3" role="alert">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                {generatedImageUrl && previewUrl ? (
                  <ImageDisplay
                    originalImageUrl={previewUrl}
                    generatedImageUrl={generatedImageUrl}
                    onReset={handleReset}
                    onRefine={handleRefine}
                    isRefining={isRefining}
                  />
                ) : (
                  <ImageUploader
                    onImageUpload={handleImageUpload}
                    onGenerate={handleGenerate}
                    prompt={prompt}
                    setPrompt={setPrompt}
                    roomType={roomType}
                    setRoomType={setRoomType}
                    previewUrl={previewUrl}
                    isLoading={isLoading}
                    catalog={catalog}
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>
      <footer className="w-full text-center py-10 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
        <p className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-[0.3em]">
          Interior AI Pro • Binary Storage v1.2
        </p>
      </footer>
    </div>
  );
};

export default App;
