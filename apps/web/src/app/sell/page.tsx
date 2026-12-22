"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { CurioLoader } from "@/components/CurioLoader";
import { Button, Input, Select } from "@curio/ui";
import { CATEGORIES, getChildCategories } from "@curio/types";
import { createClient } from "@/lib/supabase/client";
import { buildItemPath } from "@/lib/listings";
import { trackEvent } from "@/lib/analytics";
import { useTranslation } from "@/lib/i18n/client";
import Image from "next/image";
import Link from "next/link";

const CONDITIONS = [
  { value: "New", label: "New with tags", desc: "Never worn, original tags still attached." },
  { value: "Like New", label: "Like new", desc: "Worn once or twice, no flaws or signs of wear." },
  { value: "Good", label: "Good", desc: "Lightly worn, minor signs of wear, well cared for." },
  { value: "Fair", label: "Fair", desc: "Worn frequently, visible wear or minor flaws described in text." },
];

const SIZES = [
  { label: "One Size (OS)", value: "OS" },
  { label: "Extra Small (XS)", value: "XS" },
  { label: "Small (S)", value: "S" },
  { label: "Medium (M)", value: "M" },
  { label: "Large (L)", value: "L" },
  { label: "Extra Large (XL)", value: "XL" },
  { label: "Double XL (XXL)", value: "XXL" },
];

const COLORS = [
  { label: "Select color (optional)", value: "" },
  { label: "Black", value: "Black" },
  { label: "White", value: "White" },
  { label: "Beige / Cream", value: "Beige" },
  { label: "Grey", value: "Grey" },
  { label: "Brown", value: "Brown" },
  { label: "Blue / Navy", value: "Blue" },
  { label: "Green", value: "Green" },
  { label: "Red / Maroon", value: "Red" },
  { label: "Pink", value: "Pink" },
  { label: "Yellow / Gold", value: "Yellow" },
  { label: "Orange", value: "Orange" },
  { label: "Purple", value: "Purple" },
  { label: "Multi / Patterned", value: "Multi" },
];

const compressImageToBlob = (file: File): Promise<{ blob: Blob; ext: string; contentType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = (event) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Failed to load image"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1080;
        const MAX_HEIGHT = 1080;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        // Prefer WebP (~40% smaller than JPEG at identical quality), fallback to JPEG if unsupported
        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.type === "image/webp") {
              resolve({ blob: webpBlob, ext: "webp", contentType: "image/webp" });
            } else {
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob) resolve({ blob: jpegBlob, ext: "jpg", contentType: "image/jpeg" });
                  else reject(new Error("Image compression failed"));
                },
                "image/jpeg",
                0.8
              );
            }
          },
          "image/webp",
          0.78
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

function SellForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { t } = useTranslation();
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  
  // Wizard State
  const [step, setStep] = useState(1);

  // Form State
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [hasAcceptedGuidelines, setHasAcceptedGuidelines] = useState(false);
  const [guidelinesCheckbox, setGuidelinesCheckbox] = useState(false);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("");
  
  const [lvl1, setLvl1] = useState("");
  const [lvl2, setLvl2] = useState("");
  const [lvl3, setLvl3] = useState("");
  const [size, setSize] = useState("M");
  const [brand, setBrand] = useState("Unknown");
  const [color, setColor] = useState("");
  
  const [price, setPrice] = useState("");

  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
      } else {
        setUserId(session.user.id);
        const { data: user } = await supabase.from('user').select('verification_status').eq('id', session.user.id).single();
        if (user && user.verification_status !== 'verified') {
          setIsVerified(false);
        } else {
          setIsVerified(true);
        }

        // If editing an existing listing, load and prefill all steps
        if (editId) {
          const { data: existing } = await supabase
            .from("listing")
            .select("*")
            .eq("id", editId)
            .eq("seller_id", session.user.id)
            .single();

          if (existing) {
            let parsedPhotos: string[] = [];
            if (Array.isArray(existing.images)) parsedPhotos = existing.images;
            else if (typeof existing.images === "string") {
              try { parsedPhotos = JSON.parse(existing.images); } catch { parsedPhotos = [existing.images]; }
            }
            setPhotos(parsedPhotos);
            setTitle(existing.title || "");
            setDescription(existing.description || "");
            setCondition(existing.condition || "");
            setSize(existing.size || "M");
            setBrand(existing.brand || "");
            setColor(existing.color || "");
            setPrice(existing.price != null ? String(existing.price) : "");
            setHasAcceptedGuidelines(true);

            const match1 = CATEGORIES.find((c) => c.level === 1 && c.name === existing.department);
            const match2 = match1 ? CATEGORIES.find((c) => c.level === 2 && c.parentId === match1.id && c.name === existing.subcategory) : undefined;
            const match3 = match2 ? CATEGORIES.find((c) => c.level === 3 && c.parentId === match2.id && c.name === existing.category) : undefined;
            if (match1) setLvl1(match1.id);
            if (match2) setLvl2(match2.id);
            if (match3) setLvl3(match3.id);
          }
        }
      }
    }
    checkSession();
  }, [router, supabase, editId]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadMode = useRef<"gallery" | "camera">("gallery");

  const handlePhotoUpload = (mode: "gallery" | "camera" = "gallery") => {
    if (!hasAcceptedGuidelines) {
      pendingUploadMode.current = mode;
      setShowGuidelines(true);
      return;
    }
    (mode === "camera" ? cameraInputRef : fileInputRef).current?.click();
  };

  const handleAcceptGuidelines = () => {
    if (guidelinesCheckbox) {
      setHasAcceptedGuidelines(true);
      setShowGuidelines(false);
      setTimeout(() => {
        (pendingUploadMode.current === "camera" ? cameraInputRef : fileInputRef).current?.click();
      }, 100);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !userId) return;

    setUploadingPhoto(true);
    setMessage("");
    const newPhotos: string[] = [];

    for (let i = 0; i < files.length; i++) {
      if (photos.length + newPhotos.length >= 10) break;
      const file = files[i];
      try {
        const { blob, ext, contentType } = await compressImageToBlob(file);
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
        const filePath = `${userId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(filePath, blob, {
            contentType,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          console.error("Storage upload error:", uploadError);
          setMessage(`Photo upload failed: ${uploadError.message}`);
          continue;
        }

        const { data: publicUrlData } = supabase.storage
          .from("listing-images")
          .getPublicUrl(filePath);

        if (publicUrlData?.publicUrl) {
          newPhotos.push(publicUrlData.publicUrl);
        }
      } catch (err) {
        console.error("Error compressing/uploading file:", err);
        setMessage("Failed to process one of the photos. Please try again.");
      }
    }

    setPhotos((prev) => [...prev, ...newPhotos]);
    setUploadingPhoto(false);
    
    e.target.value = "";
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const nextStep = () => {
    if (step === 1 && photos.length < 3) {
      setMessage("Please upload at least 3 photos to give buyers a clear view.");
      return;
    }
    if (step === 2 && (!title || !description || !condition || !lvl3)) {
      setMessage("Please fill out details, condition, and select a category.");
      return;
    }
    setMessage("");
    const next = Math.min(step + 1, 3);
    trackEvent("sell_step", { metadata: { step: next, edit: Boolean(editId) } });
    setStep(next);
  };

  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    if (!userId) return;
    if (!price) {
      setMessage("Please enter a valid price.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const lvl1Cat = CATEGORIES.find(c => c.id === lvl1);
      const lvl2Cat = CATEGORIES.find(c => c.id === lvl2);
      const lvl3Cat = CATEGORIES.find(c => c.id === lvl3);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        department: lvl1Cat ? lvl1Cat.name : "Unknown",
        subcategory: lvl2Cat ? lvl2Cat.name : "Unknown",
        category: lvl3Cat ? lvl3Cat.name : "Unknown",
        brand: brand ? brand.trim() : "",
        condition,
        size: size ? size.trim() : "",
        color: color ? color.trim() : null,
        price: parseFloat(price),
        images: photos,
      };

      if (editId) {
        const { error } = await supabase
          .from("listing")
          .update(payload)
          .eq("id", editId)
          .eq("seller_id", userId);

        if (error) {
          setMessage(`Error: ${error.message}`);
          setLoading(false);
        } else {
          setMessage("Listing updated! Taking you there...");
          router.replace(buildItemPath(editId, payload.title));
        }
      } else {
        const { data: created, error } = await supabase
          .from("listing")
          .insert({
            ...payload,
            seller_id: userId,
            status: "active",
            moderation_status: "pending",
          })
          .select("id")
          .single();

        if (error) {
          setMessage(`Error: ${error.message}`);
          setLoading(false);
        } else {
          setMessage("Listing published! Taking you there...");
          router.replace(created?.id ? buildItemPath(created.id, payload.title) : "/");
        }
      }
    } catch {
      setMessage("Error: Unable to connect to database.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white md:bg-surface-dim pb-32 font-sans flex flex-col">
      {/* Top Nav */}
      <nav className="h-[60px] md:h-[72px] bg-white border-b border-surface-container flex items-center justify-between px-4 md:px-10 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center flex-1">
          <Logo className="text-xl" />
        </div>
        
        {/* Progress Bar */}
        <div className="flex items-center space-x-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`h-1.5 w-8 md:w-12 rounded-full transition-colors ${step >= s ? "bg-primary" : "bg-surface-container"}`} />
          ))}
        </div>

        <Link href="/">
          <Button variant="outline" size="sm" className="font-bold text-surface-tint hover:text-on-surface border-none">{t("sell.cancel")}</Button>
        </Link>
      </nav>

      <div className="max-w-xl w-full mx-auto px-4 mt-8 md:mt-16 flex-1">
        {isVerified === false ? (
          <div className="flex flex-col items-center justify-center text-center py-10 animate-fade-in">
            <div className="h-20 w-20 bg-surface-dim rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <h2 className="text-3xl font-serif font-medium text-primary mb-4">{t("sell.verifyTitle")}</h2>
            <p className="text-on-surface-variant text-base mb-8 max-w-md">{t("sell.verifyDesc")}</p>
            <Link href="/profile?tab=settings">
              <Button className="w-full font-bold bg-primary hover:bg-primary-container text-on-primary h-12 text-lg rounded shadow-xl">{t("sell.verifyCta")}</Button>
            </Link>
          </div>
        ) : (
          <>
            {step === 1 && (
          <div className="space-y-6 animate-slide-in">
            <div>
              <h1 className="text-3xl font-serif font-medium text-on-surface tracking-tight mb-2">{t("sell.uploadPhotos")}</h1>
              <p className="text-surface-tint text-base">{t("sell.uploadPhotosDesc")}</p>
            </div>
            
            {photos.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {photos.map((url, index) => (
                  <div key={index} className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-surface-container group bg-surface-container shadow-inner">
                    <Image src={url} alt={`Upload ${index + 1}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(index)}
                      className="absolute top-2 right-2 h-7 w-7 rounded-full bg-white/80 backdrop-blur-md text-on-surface flex items-center justify-center hover:bg-white transition-colors text-xs font-bold shadow z-10"
                    >
                      ✕
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-2 left-2 bg-primary text-on-primary text-[10px] uppercase font-bold px-2 py-1 rounded-md shadow-lg backdrop-blur-md z-10">{t("sell.cover")}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {photos.length < 10 && (
              <>
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto w-full">
                  <button
                    type="button"
                    onClick={() => handlePhotoUpload("camera")}
                    disabled={uploadingPhoto}
                    className="aspect-[3/4] border-2 border-dashed border-surface-container rounded-2xl flex flex-col items-center justify-center text-surface-tint hover:border-primary/60 hover:text-primary transition-all bg-surface-container/10 cursor-pointer"
                  >
                    {uploadingPhoto ? (
                      <span className="text-xs font-bold animate-pulse">{t("sell.uploading")}</span>
                    ) : (
                      <>
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider">{t("sell.takePhoto")}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePhotoUpload("gallery")}
                    disabled={uploadingPhoto}
                    className="aspect-[3/4] border-2 border-dashed border-surface-container rounded-2xl flex flex-col items-center justify-center text-surface-tint hover:border-primary/60 hover:text-primary transition-all bg-surface-container/10 cursor-pointer"
                  >
                    {uploadingPhoto ? (
                      <span className="text-xs font-bold animate-pulse">{t("sell.uploading")}</span>
                    ) : (
                      <>
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider">{t("sell.addPhoto")}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-slide-in">
            <div>
              <h1 className="text-3xl font-serif font-medium text-on-surface tracking-tight mb-2">{t("sell.itemDetails")}</h1>
              <p className="text-surface-tint text-base">{t("sell.itemDetailsDesc")}</p>
            </div>
            
            <div className="space-y-6">
              <Input
                label={t("sell.listingTitle")}
                placeholder={t("sell.listingTitlePlaceholder")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="relative">
                <label className="block text-sm font-bold text-on-surface mb-2">{t("sell.description")}</label>
                <textarea
                  className="w-full min-h-[120px] p-4 text-base text-on-surface bg-white border border-surface-container rounded-2xl outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-y"
                  placeholder={t("sell.descriptionPlaceholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              
              <div className="pt-4">
                <label className="block text-sm font-bold text-on-surface mb-3">{t("sell.condition")}</label>
                <div className="space-y-3">
                  {CONDITIONS.map((cond) => (
                    <button
                      key={cond.value}
                      type="button"
                      onClick={() => setCondition(cond.value)}
                      className={`w-full p-4 text-left rounded-2xl border-2 transition-all flex flex-col space-y-1 ${
                        condition === cond.value
                          ? "border-primary bg-primary/5"
                          : "border-surface-container bg-white hover:border-surface-container/80"
                      }`}
                    >
                      <span className="font-bold text-on-surface text-base">{cond.label}</span>
                      <span className="text-sm text-surface-tint leading-tight">{cond.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-surface-container/60">
                <label className="block text-sm font-bold text-on-surface mb-3">{t("sell.category")}</label>
                
                {/* Category Picker Breadcrumbs */}
                {(lvl1 || lvl2 || lvl3) && (
                  <div className="flex items-center space-x-2 mb-4 bg-surface-dim/40 border border-surface-container p-3.5 rounded-2xl text-xs font-bold text-primary">
                    <span className="cursor-pointer hover:underline" onClick={() => { setLvl1(""); setLvl2(""); setLvl3(""); }}>Category</span>
                    {lvl1 && (
                      <>
                        <span className="text-surface-tint/60">/</span>
                        <span className="cursor-pointer hover:underline text-on-surface" onClick={() => { setLvl2(""); setLvl3(""); }}>
                          {CATEGORIES.find(c => c.id === lvl1)?.name}
                        </span>
                      </>
                    )}
                    {lvl2 && (
                      <>
                        <span className="text-surface-tint/60">/</span>
                        <span className="cursor-pointer hover:underline text-on-surface" onClick={() => { setLvl3(""); }}>
                          {CATEGORIES.find(c => c.id === lvl2)?.name}
                        </span>
                      </>
                    )}
                    {lvl3 && (
                      <>
                        <span className="text-surface-tint/60">/</span>
                        <span className="text-primary">
                          {CATEGORIES.find(c => c.id === lvl3)?.name}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* Level 1: Audience Grid */}
                {!lvl1 && (
                  <div className="grid grid-cols-4 gap-2.5 animate-slide-in">
                    {CATEGORIES.filter(c => c.level === 1).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => { setLvl1(cat.id); setLvl2(""); setLvl3(""); }}
                        className="p-3.5 rounded-xl border-2 border-surface-container bg-white text-center hover:border-primary/60 text-xs font-extrabold text-on-surface hover:bg-surface-dim/10 transition-all cursor-pointer active:scale-95"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Level 2: Department Selection */}
                {lvl1 && !lvl2 && (
                  <div className="grid grid-cols-3 gap-2.5 animate-slide-in">
                    {getChildCategories(lvl1).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => { setLvl2(cat.id); setLvl3(""); }}
                        className="p-3.5 rounded-xl border-2 border-surface-container bg-white text-center hover:border-primary/60 text-xs font-extrabold text-on-surface hover:bg-surface-dim/10 transition-all cursor-pointer active:scale-95"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Level 3: Specific Category Selection */}
                {lvl2 && !lvl3 && (
                  <div className="grid grid-cols-2 gap-2.5 animate-slide-in">
                    {getChildCategories(lvl2).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setLvl3(cat.id)}
                        className="p-3.5 rounded-xl border-2 border-surface-container bg-white text-center hover:border-primary/60 text-xs font-extrabold text-on-surface hover:bg-surface-dim/10 transition-all cursor-pointer active:scale-95"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Finished State showing selection */}
                {lvl3 && (
                  <div className="flex items-center justify-between p-4 bg-primary/5 border-2 border-primary/20 rounded-2xl animate-slide-in">
                    <div>
                      <p className="text-[10px] font-bold text-surface-tint/80 uppercase tracking-wider mb-0.5">{t("sell.selectedCategory")}</p>
                      <p className="text-sm font-extrabold text-on-surface">
                        {CATEGORIES.find(c => c.id === lvl1)?.name} &gt; {CATEGORIES.find(c => c.id === lvl2)?.name} &gt; {CATEGORIES.find(c => c.id === lvl3)?.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setLvl1(""); setLvl2(""); setLvl3(""); }}
                      className="px-3.5 py-1.5 border-2 border-surface-container hover:border-on-surface text-xs font-bold bg-white text-on-surface rounded-xl cursor-pointer transition-all duration-300 active:scale-95"
                    >
                      {t("sell.change")}
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 grid grid-cols-2 gap-4">
                <Select
                  label={t("sell.size")}
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  options={SIZES}
                />
                <Select
                  label={t("sell.color")}
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  options={COLORS}
                />
                <div className="col-span-2">
                  <Input
                    label={t("sell.brand")}
                    placeholder={t("sell.brandPlaceholder")}
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-slide-in">
            <div>
              <h1 className="text-3xl font-serif font-medium text-on-surface tracking-tight mb-2">{t("sell.setPrice")}</h1>
              <p className="text-surface-tint text-base">{t("sell.setPriceDesc")}</p>
            </div>
            
            <div className="relative group pt-4">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none z-10 pt-4">
                <span className="text-3xl font-bold text-surface-tint">₨</span>
              </div>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full pl-16 pr-6 py-6 text-4xl font-extrabold text-on-surface bg-white border-2 border-surface-container rounded-3xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-surface-container/80"
              />
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Fixed Bottom Action Bar */}
      {isVerified !== false && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-surface-container p-4 px-6 md:p-6 flex items-center justify-between z-50 md:bg-transparent md:border-none md:max-w-xl md:mx-auto md:w-full md:pb-10">
          <div className="flex-1">
            {step > 1 ? (
               <Button variant="outline" size="lg" onClick={prevStep} className="h-14 font-bold border-2 border-surface-container rounded-2xl w-32 bg-white">{t("sell.back")}</Button>
            ) : (
               <div />
            )}
          </div>
          
          <div className="flex-1 flex justify-end">
            {message && <span className="absolute -top-12 right-6 px-4 py-2 bg-primary text-on-primary text-xs font-bold rounded-lg shadow-lg animate-fade-in">{message}</span>}
            
            {step < 3 ? (
              <Button variant="primary" size="lg" onClick={nextStep} className="h-14 font-bold text-lg rounded-2xl w-40 shadow-xl shadow-primary/20">{t("sell.next")}</Button>
            ) : (
              <Button variant="primary" size="lg" onClick={handleSubmit} disabled={loading} className="h-14 font-bold text-lg rounded-2xl w-48 shadow-xl shadow-primary/20">
                {editId ? (loading ? t("sell.saving") : t("sell.saveChanges")) : (loading ? t("sell.publishing") : t("sell.publishItem"))}
              </Button>
            )}
          </div>
        </div>
      )}
      
      {/* Guidelines Modal */}
      {isVerified !== false && showGuidelines && (
        <div className="fixed inset-0 z-[100] bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-md p-8 shadow-2xl relative animate-slide-in">
            <button onClick={() => setShowGuidelines(false)} className="absolute top-6 right-6 text-primary/50 hover:text-primary font-bold text-xl leading-none">✕</button>
            <h3 className="text-2xl font-serif font-medium text-primary mb-2">{t("sell.guidelinesTitle")}</h3>
            <p className="text-primary/70 text-sm mb-6 font-medium">{t("sell.guidelinesSub")}</p>
            
            <div className="space-y-4 mb-8">
              <div className="flex items-start">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mr-3 shrink-0">1</div>
                <p className="text-sm text-primary"><strong className="font-serif font-extrabold">Bright, natural lighting.</strong> No dark rooms or harsh flash.</p>
              </div>
              <div className="flex items-start">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mr-3 shrink-0">2</div>
                <p className="text-sm text-primary"><strong className="font-serif font-extrabold">Show all angles.</strong> Include tags, soles, and any flaws.</p>
              </div>
              <div className="flex items-start">
                <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold mr-3 shrink-0">3</div>
                <p className="text-sm text-primary"><strong className="font-serif font-extrabold">Clean background.</strong> Avoid messy beds or cluttered floors.</p>
              </div>
            </div>

            <label className="flex items-start space-x-3 mb-8 cursor-pointer bg-surface p-4 rounded-xl border border-surface-container hover:border-primary/30 transition-colors">
              <input 
                type="checkbox" 
                checked={guidelinesCheckbox} 
                onChange={(e) => setGuidelinesCheckbox(e.target.checked)} 
                className="mt-0.5 w-5 h-5 rounded border-surface-container text-primary focus:ring-primary" 
              />
              <span className="text-sm font-bold text-primary leading-tight">{t("sell.guidelinesPromise")}</span>
            </label>

            <Button 
              variant="primary" 
              onClick={handleAcceptGuidelines} 
              disabled={!guidelinesCheckbox} 
              className="w-full h-12 text-base rounded-xl font-bold"
            >
              {t("sell.continueUpload")}
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function SellPage() {
  return (
    <Suspense fallback={<CurioLoader />}>
      <SellForm />
    </Suspense>
  );
}
