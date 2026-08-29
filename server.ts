import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { User, Business, Service, Employee, WorkingDaySchedule, QuickReply, Appointment, Message, UserRole, Review } from "./src/types.ts";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// File-based Storage
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE_PATH = path.join(DATA_DIR, "berbero_db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface DB {
  users: Map<string, User & { passwordHash: string }>;
  businesses: Map<string, Business>;
  appointments: Map<string, Appointment>;
  reviews: Map<string, Review>;
  messages: Message[];
  sessions: Map<string, { userId: string; createdAt: number }>;
  auditLogs: { id: string; timestamp: string; action: string; userId: string; role: string; details: string }[];
}

const defaultWorkingHours: WorkingDaySchedule[] = [
  { dayName: "Pazartesi", dayKey: "monday", open: "09:00", close: "20:00", isOpen: true },
  { dayName: "Salı", dayKey: "tuesday", open: "09:00", close: "20:00", isOpen: true },
  { dayName: "Çarşamba", dayKey: "wednesday", open: "09:00", close: "20:00", isOpen: true },
  { dayName: "Perşembe", dayKey: "thursday", open: "09:00", close: "20:00", isOpen: true },
  { dayName: "Cuma", dayKey: "friday", open: "09:00", close: "21:00", isOpen: true },
  { dayName: "Cumartesi", dayKey: "saturday", open: "09:00", close: "21:00", isOpen: true },
  { dayName: "Pazar", dayKey: "sunday", open: "10:00", close: "18:00", isOpen: false },
];

const db: DB = {
  users: new Map(),
  businesses: new Map(),
  appointments: new Map(),
  reviews: new Map(),
  messages: [],
  sessions: new Map(),
  auditLogs: [],
};

function saveDB() {
  try {
    const serialized = {
      users: Array.from(db.users.entries()),
      businesses: Array.from(db.businesses.entries()),
      appointments: Array.from(db.appointments.entries()),
      reviews: Array.from(db.reviews.entries()),
      messages: db.messages,
      sessions: Array.from(db.sessions.entries()),
      auditLogs: db.auditLogs.slice(-100),
    };
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(serialized, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to persist database to file:", err);
  }
}

function loadDB() {
  if (fs.existsSync(DB_FILE_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(DB_FILE_PATH, "utf-8"));
      db.users = new Map(data.users || []);
      db.businesses = new Map(data.businesses || []);
      db.appointments = new Map(data.appointments || []);
      db.reviews = new Map(data.reviews || []);
      db.messages = data.messages || [];
      db.sessions = new Map(data.sessions || []);
      db.auditLogs = data.auditLogs || [];
      console.log(`[BERBERO] Database loaded successfully from ${DB_FILE_PATH}.`);
      return;
    } catch (err) {
      console.error("Failed to parse database file, reseeding initial data:", err);
    }
  }

  // Seed initial dataset
  seedDatabase();
  saveDB();
  console.log(`[BERBERO] Database seeded and saved to ${DB_FILE_PATH}.`);
}

// Seed initial data for Şanlıurfa
function seedDatabase() {
  // 1. Super Admin
  const adminId = "user_admin_1";
  db.users.set(adminId, {
    id: adminId,
    name: "BERBERO Sistem Yöneticisi",
    phone: "05420000063",
    email: "admin@berbero.com",
    role: "SUPER_ADMIN",
    passwordHash: "123456",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date().toISOString(),
  });

  // 2. Customer
  const customerId = "user_customer_1";
  db.users.set(customerId, {
    id: customerId,
    name: "Mehmet Demir",
    phone: "05413336363",
    email: "mehmet@musteri.com",
    role: "CUSTOMER",
    passwordHash: "123456",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date().toISOString(),
  });

  // Real Barbers List for Şanlıurfa
  const realBarbersData: Array<{
    id: string;
    ownerId: string;
    ownerName: string;
    ownerPhone: string;
    ownerEmail: string;
    name: string;
    category: string;
    description: string;
    phone: string;
    email: string;
    address: string;
    district: string;
    city: string;
    coordinates: { lat: number; lng: number };
    logo: string;
    coverImage: string;
    rating: number;
    reviewCount: number;
    services: Service[];
    employees: Employee[];
    reviews: Array<{ author: string; rating: number; text: string; service: string }>;
  }> = [
    // 1. HALİLİYE - Medo Erkek Kuaför Salonu
    {
      id: "biz_medo_kuafor",
      ownerId: "user_medo_owner",
      ownerName: "Mehmet Doğan (Medo Usta)",
      ownerPhone: "05421116301",
      ownerEmail: "medo@urfaberber.com",
      name: "Medo Erkek Kuaför Salonu (Mehmet Doğan)",
      category: "Erkek Kuaförü & VIP Bakım",
      description: "Şanlıurfa Haliliye Ulubatlı Gap Caddesi'nde saç kesimi, sakal tasarımı, cilt bakımı, buharlı gözenek açma ve keratin düzleştirme hizmetleri.",
      phone: "04143136301",
      email: "info@medokuafor.com",
      address: "Ulubatlı Mah. Gap Caddesi Farabi Apt. No: 10, Haliliye / Şanlıurfa",
      district: "Haliliye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1685, lng: 38.7995 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 248,
      services: [
        { id: "srv_medo_1", name: "Klasik & Modern Saç Kesimi", durationMinutes: 30, price: 250, description: "Yıkama, fön ve şekillendirme dahil", category: "HAIRCUT" },
        { id: "srv_medo_2", name: "Sıcak Havlu Ustura Sakal Tıraşı", durationMinutes: 20, price: 150, description: "Buharlı yumuşatma ve cilt masajı", category: "BEARD" },
        { id: "srv_medo_3", name: "Full VIP Bakım (Saç + Sakal + Maske)", durationMinutes: 50, price: 420, description: "Saç kesimi, sakal tıraşı ve siyah nokta kil maskesi", category: "COMBO" },
        { id: "srv_medo_4", name: "Keratin Saç Düzleştirme & Bakım", durationMinutes: 60, price: 500, description: "Özel keratin formülü ile saç besleme", category: "CARE" },
      ],
      employees: [
        { id: "emp_medo_1", name: "Mehmet Doğan", title: "Baş Kuaför & Kurucu", phone: "05421116301", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_medo_1", "srv_medo_2", "srv_medo_3", "srv_medo_4"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
        { id: "emp_medo_2", name: "Ahmet Kalfa", title: "Fade Uzmanı", phone: "05421116302", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_medo_1", "srv_medo_2"], workingDays: ["tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] },
      ],
      reviews: [
        { author: "Mehmet Demir", rating: 5, text: "Medo Usta Haliliye'nin en iyi kuaförlerinden biri. Gap caddesinde çok nezih ve temiz bir salon.", service: "Klasik & Modern Saç Kesimi" },
        { author: "Halil Çelik", rating: 5, text: "Buharlı sıcak havlu sakal tıraşı çok rahatlatıcı, randevu saatinde sıra beklemedik.", service: "Sıcak Havlu Ustura Sakal Tıraşı" },
      ],
    },

    // 2. HALİLİYE - Efor Erkek Kuaförü (Halit Usta)
    {
      id: "biz_efor_kuafor",
      ownerId: "user_efor_owner",
      ownerName: "Halit Usta",
      ownerPhone: "05422226302",
      ownerEmail: "halit@eforkuafor.com",
      name: "Efor Erkek Kuaförü (Halit Usta)",
      category: "Erkek Kuaförü & Berber",
      description: "Haliliye Yenişehir Mahallesi 111. Sokak'ta yılların tecrübesiyle usta saç kesimi, modern sakal şekillendirme ve cilt bakımı.",
      phone: "04143146302",
      email: "info@eforkuafor.com",
      address: "Yenişehir Mah. 111. Sokak No: 8, Haliliye / Şanlıurfa",
      district: "Haliliye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1690, lng: 38.7980 },
      logo: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 195,
      services: [
        { id: "srv_efor_1", name: "Yenişehir Trend Saç Kesimi", durationMinutes: 30, price: 240, description: "Kişiye özel saç modeli ve yıkama", category: "HAIRCUT" },
        { id: "srv_efor_2", name: "Ustura Sakal & Bıyık Tasarımı", durationMinutes: 20, price: 140, description: "Milimetrik sakal çizgisi ve losyon", category: "BEARD" },
        { id: "srv_efor_3", name: "Full Bakım Paketi", durationMinutes: 45, price: 380, description: "Saç, sakal, kafa masajı ve maske", category: "COMBO" },
      ],
      employees: [
        { id: "emp_efor_1", name: "Halit Usta", title: "Master Barber", phone: "05422226302", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_efor_1", "srv_efor_2", "srv_efor_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Mustafa Kaya", rating: 5, text: "Yenişehir'de güvenle gittiğimiz tek kuaför. İşçilik ve ilgi çok iyi.", service: "Yenişehir Trend Saç Kesimi" },
      ],
    },

    // 3. HALİLİYE - Fashion Plate Hair Salon (Mesut Portakal)
    {
      id: "biz_fashion_plate",
      ownerId: "user_fashion_owner",
      ownerName: "Mesut Portakal",
      ownerPhone: "05423336303",
      ownerEmail: "mesut@fashionplate.com",
      name: "Fashion Plate Hair Salon (Mesut Portakal)",
      category: "VIP Bakım & Saç Tasarımı",
      description: "Mimar Sinan Mahallesi 117. Sokak'ta lüks salon konsepti, profesyonel saç renklendirme, keratin düzleştirme ve VIP damat hizmetleri.",
      phone: "04143156303",
      email: "info@fashionplate.com",
      address: "Mimar Sinan Mah. 117. Sokak No: 7/B, Haliliye / Şanlıurfa",
      district: "Haliliye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1670, lng: 38.8010 },
      logo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 220,
      services: [
        { id: "srv_fp_1", name: "Fashion Özel Saç Kesimi", durationMinutes: 35, price: 280, description: "Yüz tipine özel kesim ve stil danışmanlığı", category: "HAIRCUT" },
        { id: "srv_fp_2", name: "VIP Sakal Bakımı & Yağ Terapisi", durationMinutes: 20, price: 160, description: "Sıcak havlu, sakal yumuşatma ve hat belirleme", category: "BEARD" },
        { id: "srv_fp_3", name: "Damat Tıraşı VIP Özel Paket", durationMinutes: 90, price: 950, description: "Baştan aşağı özel gün bakımı ve cilt peelingi", category: "COMBO" },
      ],
      employees: [
        { id: "emp_fp_1", name: "Mesut Portakal", title: "Stilist & Salon Sahibi", phone: "05423336303", avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_fp_1", "srv_fp_2", "srv_fp_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Ömer Faruk", rating: 5, text: "Mesut Bey saç tasarımında Urfa'nın en iyilerinden. Salon çok temiz ve ferah.", service: "Fashion Özel Saç Kesimi" },
      ],
    },

    // 4. HALİLİYE - By Damat Erkek Kuaförü
    {
      id: "biz_by_damat",
      ownerId: "user_damat_owner",
      ownerName: "Mahmut Usta",
      ownerPhone: "05424446304",
      ownerEmail: "mahmut@bydamat.com",
      name: "By Damat Erkek Kuaförü",
      category: "VIP Bakım & Erkek Kuaförü",
      description: "Recep Tayyip Erdoğan Bulvarı üzerinde damat tıraşı, sıcak buharlı cilt bakımı ve modern saç modelleri ile hizmetinizde.",
      phone: "04143166304",
      email: "info@bydamat.com",
      address: "Recep Tayyip Erdoğan Bulvarı No: 185/D, Haliliye / Şanlıurfa",
      district: "Haliliye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1710, lng: 38.8040 },
      logo: "https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 165,
      services: [
        { id: "srv_bd_1", name: "Klasik & Trend Kesim", durationMinutes: 30, price: 250, description: "Yıkama ve fön dahil", category: "HAIRCUT" },
        { id: "srv_bd_2", name: "Damatlık Özel Bakım & Tıraş", durationMinutes: 80, price: 850, description: "Cilt maskesi, kafa masajı ve saç tasarımı", category: "COMBO" },
      ],
      employees: [
        { id: "emp_bd_1", name: "Mahmut Usta", title: "Baş Berber", phone: "05424446304", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_bd_1", "srv_bd_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Emre Güneş", rating: 5, text: "Düğün günümde buradaydım, harika bir hazırlık yaptılar. Çok teşekkürler!", service: "Damatlık Özel Bakım & Tıraş" },
      ],
    },

    // 5. KARAKÖPRÜ - Barber Korkmaz Hair Studio
    {
      id: "biz_barber_korkmaz",
      ownerId: "user_korkmaz_owner",
      ownerName: "Kadir Korkmaz",
      ownerPhone: "05425556305",
      ownerEmail: "kadir@barberkorkmaz.com",
      name: "Barber Korkmaz Hair Studio",
      category: "Fade & Modern Stil",
      description: "Karaköprü Akbayır Mahallesi 1031. Sokak'ta son trend saç modelleri, sıfır fade geçişleri ve özel sakal şekillendirme stüdyosu.",
      phone: "04143476305",
      email: "info@barberkorkmaz.com",
      address: "Akbayır Mah. 1031. Sokak No: 16, Karaköprü / Şanlıurfa",
      district: "Karaköprü",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1930, lng: 38.7915 },
      logo: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 280,
      services: [
        { id: "srv_bk_1", name: "Skin Fade & Modern Saç Kesimi", durationMinutes: 35, price: 290, description: "Milimetrik geçişli fade ve kafa masajı", category: "HAIRCUT" },
        { id: "srv_bk_2", name: "Studio Sakal Tasarımı & Sıcak Havlu", durationMinutes: 20, price: 170, description: "Buharlı ustura tıraşı ve sakal bakım yağı", category: "BEARD" },
        { id: "srv_bk_3", name: "Korkmaz VIP Combo", durationMinutes: 55, price: 450, description: "Saç, sakal, kafa masajı ve gözenek maskesi", category: "COMBO" },
      ],
      employees: [
        { id: "emp_bk_1", name: "Kadir Korkmaz", title: "Master Fade Artist", phone: "05425556305", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_bk_1", "srv_bk_2", "srv_bk_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Serkan Taş", rating: 5, text: "Karaköprü'de fade kesimi en iyi yapan yer. Kadir Usta işinin ehli.", service: "Skin Fade & Modern Saç Kesimi" },
      ],
    },

    // 6. KARAKÖPRÜ - İbrahim Vahap Erkek Kuaförü
    {
      id: "biz_ibrahim_vahap",
      ownerId: "user_vahap_owner",
      ownerName: "İbrahim Vahap",
      ownerPhone: "05426666306",
      ownerEmail: "vahap@ibrahimvahap.com",
      name: "İbrahim Vahap Erkek Kuaförü",
      category: "Erkek Kuaförü & VIP Bakım",
      description: "Karaköprü Doğukent Mahallesi 105. Cadde üzerinde ferah atmosfer, hijyenik aletler ve usta ellerden saç-sakal hizmeti.",
      phone: "04143486306",
      email: "info@ibrahimvahap.com",
      address: "Doğukent Mah. 105. Cadde No: 114, Karaköprü / Şanlıurfa",
      district: "Karaköprü",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1960, lng: 38.7950 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 184,
      services: [
        { id: "srv_iv_1", name: "Doğukent VIP Saç Kesimi", durationMinutes: 30, price: 260, description: "Yıkama, fön ve stil sabitleme", category: "HAIRCUT" },
        { id: "srv_iv_2", name: "Ustura Sakal Tıraşı", durationMinutes: 20, price: 150, description: "Geleneksel sıcak havlu ve kolonya", category: "BEARD" },
      ],
      employees: [
        { id: "emp_iv_1", name: "İbrahim Vahap", title: "Baş Kuaför", phone: "05426666306", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_iv_1", "srv_iv_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Barış Yıldırım", rating: 5, text: "Doğukent'te sakin ve çok temiz bir salon. İbrahim Usta'ya teşekkürler.", service: "Doğukent VIP Saç Kesimi" },
      ],
    },

    // 7. KARAKÖPRÜ - Mehmet Dağ Erkek Kuaför
    {
      id: "biz_mehmet_dag",
      ownerId: "user_dag_owner",
      ownerName: "Mehmet Dağ",
      ownerPhone: "05427776307",
      ownerEmail: "mehmet@mehmetdag.com",
      name: "Mehmet Dağ Erkek Kuaför",
      category: "Premium Erkek Bakım & Stil",
      description: "Güzelşehir / Atakent kafe karşısında lüks bekleme alanı, espresso ikramı, modern saç kesimleri ve sakal bakımı.",
      phone: "04143496307",
      email: "info@mehmetdag.com",
      address: "Atakent Mah. Güzelşehir Kafe Karşısı No: 12, Karaköprü / Şanlıurfa",
      district: "Karaköprü",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1985, lng: 38.7890 },
      logo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 215,
      services: [
        { id: "srv_md_1", name: "Premium Saç Kesimi & Yıkama", durationMinutes: 35, price: 300, description: "Kişiye özel yüz hatlarına uygun kesim", category: "HAIRCUT" },
        { id: "srv_md_2", name: "Sıcak Havlu Sakal & Cilt Terapisi", durationMinutes: 25, price: 180, description: "Buhar ve özel bitkisel losyon", category: "BEARD" },
      ],
      employees: [
        { id: "emp_md_1", name: "Mehmet Dağ", title: "Master Barber", phone: "05427776307", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_md_1", "srv_md_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Fatih Polat", rating: 5, text: "Atakent'in en lüks salonu. Randevuma tam vaktinde alındım.", service: "Premium Saç Kesimi & Yıkama" },
      ],
    },

    // 8. EYYÜBİYE - Kuaför Resul
    {
      id: "biz_kuafor_resul",
      ownerId: "user_resul_owner",
      ownerName: "Resul Usta",
      ownerPhone: "05428886308",
      ownerEmail: "resul@kuaforresul.com",
      name: "Kuaför Resul Erkek Kuaförü",
      category: "Geleneksel Ustura & Berber",
      description: "Eyyübiye Akşemsettin Mahallesi 2381. Sokak'ta samimi esnaf kültürü, usta makas kesimi ve klasik sıcak havlu sakal tıraşı.",
      phone: "04142166308",
      email: "info@kuaforresul.com",
      address: "Akşemsettin Mah. 2381. Sokak No: 70, Eyyübiye / Şanlıurfa",
      district: "Eyyübiye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1460, lng: 38.7820 },
      logo: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 156,
      services: [
        { id: "srv_kr_1", name: "Klasik Usta Saç Kesimi", durationMinutes: 25, price: 200, description: "Makas ve tarak ustalığı", category: "HAIRCUT" },
        { id: "srv_kr_2", name: "Sıcak Havlu Sakal Tıraşı", durationMinutes: 15, price: 120, description: "Geleneksel ustura ve limon kolonyası", category: "BEARD" },
      ],
      employees: [
        { id: "emp_kr_1", name: "Resul Usta", title: "Baş Berber", phone: "05428886308", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_kr_1", "srv_kr_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "İbrahim Halil", rating: 5, text: "Resul Usta gerçek bir Urfa esnafı. Eli çok hafif, ustura tıraşı mükemmel.", service: "Sıcak Havlu Sakal Tıraşı" },
      ],
    },

    // 9. EYYÜBİYE - Yetimoğlu Erkek Kuaförü (Balıklıgöl Civarı)
    {
      id: "biz_yetimoglu",
      ownerId: "user_yetimoglu_owner",
      ownerName: "Halil Yetimoğlu",
      ownerPhone: "05429996309",
      ownerEmail: "halil@yetimoglu.com",
      name: "Yetimoğlu Erkek Kuaförü (Balıklıgöl Çarşısı)",
      category: "Geleneksel Berber Salonu",
      description: "Haleplibahçe ve Balıklıgöl Çarşısı 2378. Sokak'ta 30 yılı aşkın esnaflık geleneği ile klasik Urfa tıraşı ve mırra ikramı.",
      phone: "04142176309",
      email: "info@yetimoglu.com",
      address: "Haleplibahçe Mah. Balıklıgöl Çarşısı 2378. Sokak No: 22A, Eyyübiye / Şanlıurfa",
      district: "Eyyübiye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1485, lng: 38.7850 },
      logo: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 204,
      services: [
        { id: "srv_yt_1", name: "Geleneksel Balıklıgöl Tıraşı", durationMinutes: 30, price: 210, description: "Saç kesimi ve sıcak havlu sakal", category: "COMBO" },
        { id: "srv_yt_2", name: "Sakal Tıraşı & Kolonya", durationMinutes: 15, price: 120, description: "Ustura ile sakal düzeltme", category: "BEARD" },
      ],
      employees: [
        { id: "emp_yt_1", name: "Halil Yetimoğlu", title: "Kıdemli Usta", phone: "05429996309", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_yt_1", "srv_yt_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Kadir Aslan", rating: 5, text: "Balıklıgöl civarındayken uğradım, ilgi alaka ve mırra ikramı çok güzeldi.", service: "Geleneksel Balıklıgöl Tıraşı" },
      ],
    },

    // 10. SİVEREK - Sedat Life Berber Salonu
    {
      id: "biz_sedat_life",
      ownerId: "user_sedat_owner",
      ownerName: "Sedat Usta",
      ownerPhone: "05431116310",
      ownerEmail: "sedat@sedatlife.com",
      name: "Sedat Life Berber Salonu",
      category: "Erkek Kuaförü & Berber",
      description: "Siverek Ayvanat Mahallesi 36. Sokak'ta genç ve enerjik kadrosuyla modern saç tasarımları, sakal bakımı ve cilt peelingi.",
      phone: "04145526310",
      email: "info@sedatlife.com",
      address: "Ayvanat Mah. Ayvanat 36. Sokak No: 14, Siverek / Şanlıurfa",
      district: "Siverek",
      city: "Şanlıurfa",
      coordinates: { lat: 37.7560, lng: 39.3190 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 140,
      services: [
        { id: "srv_sl_1", name: "Siverek Trend Saç Kesimi", durationMinutes: 30, price: 220, description: "Fade kesim ve kafa masajı", category: "HAIRCUT" },
        { id: "srv_sl_2", name: "Buharlı Sakal Şekillendirme", durationMinutes: 20, price: 130, description: "Sıcak havlu ve ustura", category: "BEARD" },
      ],
      employees: [
        { id: "emp_sl_1", name: "Sedat Usta", title: "Baş Kuaför", phone: "05431116310", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_sl_1", "srv_sl_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Yakup Çiftçi", rating: 5, text: "Siverek'te işini bu kadar özenle yapan az bulunur. Sedat Usta on numara.", service: "Siverek Trend Saç Kesimi" },
      ],
    },

    // 11. VİRANŞEHİR - Las Vegas Hair Designer Viranşehir
    {
      id: "biz_las_vegas",
      ownerId: "user_lasvegas_owner",
      ownerName: "Cihan Usta",
      ownerPhone: "05432226311",
      ownerEmail: "cihan@lasvegashair.com",
      name: "Las Vegas Hair Designer Viranşehir",
      category: "VIP Bakım & Saç Tasarımı",
      description: "Viranşehir Yenişehir Mahallesi Emniyet Sokak'ta VIP koltuklar, modern fade, saç bakım serumları ve sıcak havlu sakal tasarımı.",
      phone: "04145116311",
      email: "info@lasvegashair.com",
      address: "Yenişehir Mah. Emniyet Sokak No: 18, Viranşehir / Şanlıurfa",
      district: "Viranşehir",
      city: "Şanlıurfa",
      coordinates: { lat: 37.2340, lng: 39.7620 },
      logo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 168,
      services: [
        { id: "srv_lv_1", name: "Las Vegas VIP Saç Kesimi", durationMinutes: 35, price: 260, description: "Özel saç tasarımı ve yıkama", category: "HAIRCUT" },
        { id: "srv_lv_2", name: "Sakal Çizgisi & Buharlı Tıraş", durationMinutes: 20, price: 140, description: "Ustura ve sakal yağı", category: "BEARD" },
      ],
      employees: [
        { id: "emp_lv_1", name: "Cihan Usta", title: "Lead Stylist", phone: "05432226311", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_lv_1", "srv_lv_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Mahsum Yıldız", rating: 5, text: "Viranşehir'in en profesyonel salonu. Randevu sistemiyle beklemek yok.", service: "Las Vegas VIP Saç Kesimi" },
      ],
    },

    // 12. BİRECİK - İtimat Erkek Kuaförü
    {
      id: "biz_itimat_birecik",
      ownerId: "user_itimat_owner",
      ownerName: "Murat Sevil",
      ownerPhone: "05433336312",
      ownerEmail: "murat@itimatbirecik.com",
      name: "İtimat Erkek Kuaförü (Murat Sevil)",
      category: "Erkek Kuaförü & Berber",
      description: "Birecik Meydan Mahallesi Mimar Sinan Caddesi'nde Fırat nehri kıyısında 20 yıllık esnaf tecrübesiyle klasik ve modern saç-sakal kesimi.",
      phone: "04146526312",
      email: "info@itimatbirecik.com",
      address: "Meydan Mah. Mimar Sinan Cad. No: 31/A, Birecik / Şanlıurfa",
      district: "Birecik",
      city: "Şanlıurfa",
      coordinates: { lat: 37.0250, lng: 37.9780 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 172,
      services: [
        { id: "srv_ib_1", name: "Birecik Klasik Saç Kesimi", durationMinutes: 30, price: 230, description: "Yıkama ve fön dahil", category: "HAIRCUT" },
        { id: "srv_ib_2", name: "Sıcak Havlu Sakal Tıraşı", durationMinutes: 20, price: 130, description: "Ustura ve limon çiçeği kolonyası", category: "BEARD" },
      ],
      employees: [
        { id: "emp_ib_1", name: "Murat Sevil", title: "Baş Usta", phone: "05433336312", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_ib_1", "srv_ib_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Kemal Korkut", rating: 5, text: "Birecik'te tek geçerim, Murat Usta'nın makas işçiliği harika.", service: "Birecik Klasik Saç Kesimi" },
      ],
    },

    // 13. SURUÇ - Asil Erkek Kuaförü
    {
      id: "biz_asil_suruc",
      ownerId: "user_suruc_owner",
      ownerName: "Salih Usta",
      ownerPhone: "05434446313",
      ownerEmail: "salih@asilsuruc.com",
      name: "Asil Erkek Kuaförü Suruç",
      category: "Erkek Kuaförü & Berber",
      description: "Suruç Cumhuriyet Mahallesi 11 Nisan Caddesi'nde modern saç-sakal tasarımları, buharlı tıraş ve cilt bakımı.",
      phone: "04146116313",
      email: "info@asilsuruc.com",
      address: "Cumhuriyet Mah. 11 Nisan Cad. No: 28, Suruç / Şanlıurfa",
      district: "Suruç",
      city: "Şanlıurfa",
      coordinates: { lat: 36.9750, lng: 38.4250 },
      logo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&auto=format&fit=crop&q=80",
      rating: 4.7,
      reviewCount: 110,
      services: [
        { id: "srv_as_1", name: "Suruç Trend Saç Kesimi", durationMinutes: 30, price: 210, description: "Klasik ve fade modeller", category: "HAIRCUT" },
        { id: "srv_as_2", name: "Sakal Tıraşı & Bıyık Ayarı", durationMinutes: 15, price: 120, description: "Ustura ve nemlendirici", category: "BEARD" },
      ],
      employees: [
        { id: "emp_as_1", name: "Salih Usta", title: "Baş Kuaför", phone: "05434446313", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_as_1", "srv_as_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Ramazan Şen", rating: 5, text: "Suruç merkezde çok nezih bir berber dükkanı, tavsiye ederim.", service: "Suruç Trend Saç Kesimi" },
      ],
    },

    // 14. CEYLANPINAR - Karizma Erkek Kuaförü Ceylanpınar
    {
      id: "biz_karizma_ceylanpinar",
      ownerId: "user_ceylanpinar_owner",
      ownerName: "Vedat Usta",
      ownerPhone: "05435556314",
      ownerEmail: "vedat@karizmaceylan.com",
      name: "Karizma Erkek Kuaförü Ceylanpınar",
      category: "Erkek Kuaförü & Berber",
      description: "Ceylanpınar Bahçelievler Mahallesi Viranşehir Caddesi'nde hijyenik ortam ve ustalıkla saç-sakal kesimi.",
      phone: "04144716314",
      email: "info@karizmaceylan.com",
      address: "Bahçelievler Mah. Viranşehir Cad. No: 34, Ceylanpınar / Şanlıurfa",
      district: "Ceylanpınar",
      city: "Şanlıurfa",
      coordinates: { lat: 36.8350, lng: 39.7610 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 95,
      services: [
        { id: "srv_kc_1", name: "Ceylanpınar Usta Kesim", durationMinutes: 30, price: 200, description: "Saç kesimi ve yıkama", category: "HAIRCUT" },
        { id: "srv_kc_2", name: "Sıcak Havlu Sakal Tıraşı", durationMinutes: 20, price: 120, description: "Geleneksel ustura", category: "BEARD" },
      ],
      employees: [
        { id: "emp_kc_1", name: "Vedat Usta", title: "Baş Kuaför", phone: "05435556314", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_kc_1", "srv_kc_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Mehmet Ali", rating: 5, text: "Ceylanpınar'da güvenle tıraş olabileceğiniz en iyi yer.", service: "Ceylanpınar Usta Kesim" },
      ],
    },

    // 15. AKÇAKALE - Yıldız Erkek Kuaförü
    {
      id: "biz_yildiz_akcakale",
      ownerId: "user_akcakale_owner",
      ownerName: "Tahir Yıldız",
      ownerPhone: "05436666315",
      ownerEmail: "tahir@yildizkuafor.com",
      name: "Yıldız Erkek Kuaförü Akçakale",
      category: "Erkek Kuaförü & Berber",
      description: "Akçakale Süleyman Şah Mahallesi İstasyon Caddesi üzerinde samimi esnaflık ve titiz saç-sakal hizmeti.",
      phone: "04144116315",
      email: "info@yildizakcakale.com",
      address: "Süleyman Şah Mah. İstasyon Cad. No: 19, Akçakale / Şanlıurfa",
      district: "Akçakale",
      city: "Şanlıurfa",
      coordinates: { lat: 36.7110, lng: 38.9480 },
      logo: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80",
      rating: 4.7,
      reviewCount: 88,
      services: [
        { id: "srv_ya_1", name: "Klasik Saç Kesimi", durationMinutes: 30, price: 190, description: "Yıkama ve fön", category: "HAIRCUT" },
        { id: "srv_ya_2", name: "Ustura Sakal Tıraşı", durationMinutes: 15, price: 110, description: "Sıcak havlu ve kolonya", category: "BEARD" },
      ],
      employees: [
        { id: "emp_ya_1", name: "Tahir Yıldız", title: "Baş Berber", phone: "05436666315", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_ya_1", "srv_ya_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Hasan Çelik", rating: 5, text: "Tahir Usta Akçakale'nin emektar berberidir, ellerine sağlık.", service: "Klasik Saç Kesimi" },
      ],
    },

    // 16. HARRAN - Harran Tarihi Kümbet Berber Salonu
    {
      id: "biz_harran_tarihi",
      ownerId: "user_harran_owner",
      ownerName: "İsa Usta",
      ownerPhone: "05437776316",
      ownerEmail: "isa@harranberber.com",
      name: "Harran Tarihi Kümbet Berber Salonu",
      category: "Geleneksel Ustura & Berber",
      description: "Harran Sümer Mahallesi Tarihi Kümbet Evleri yolunda geleneksel sıcak havlu tıraşı ve yerli-yabancı misafirlere özel ilgi.",
      phone: "04144416316",
      email: "info@harranberber.com",
      address: "Sümer Mah. Tarihi Kümbet Evleri Yolu No: 7, Harran / Şanlıurfa",
      district: "Harran",
      city: "Şanlıurfa",
      coordinates: { lat: 36.8620, lng: 39.0280 },
      logo: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 125,
      services: [
        { id: "srv_ht_1", name: "Harran Tarihi Makas Kesimi", durationMinutes: 25, price: 190, description: "Geleneksel kesim", category: "HAIRCUT" },
        { id: "srv_ht_2", name: "Sıcak Havlu Ustura Sakal", durationMinutes: 20, price: 120, description: "Buharlı yumuşatma", category: "BEARD" },
      ],
      employees: [
        { id: "emp_ht_1", name: "İsa Usta", title: "Baş Usta", phone: "05437776316", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_ht_1", "srv_ht_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Murat Güler", rating: 5, text: "Harran gezimizde denk geldik, harika bir esnaf samimiyeti.", service: "Harran Tarihi Makas Kesimi" },
      ],
    },

    // 17. HİLVAN - Prestij Erkek Kuaförü Hilvan
    {
      id: "biz_prestij_hilvan",
      ownerId: "user_hilvan_owner",
      ownerName: "Cemal Usta",
      ownerPhone: "05438886317",
      ownerEmail: "cemal@prestijhilvan.com",
      name: "Prestij Erkek Kuaförü Hilvan",
      category: "Erkek Kuaförü & Berber",
      description: "Hilvan Bağlar Mahallesi İnönü Caddesi'nde modern salon düzeni, hızlı randevu ve temiz saç-sakal kesimi.",
      phone: "04146816317",
      email: "info@prestijhilvan.com",
      address: "Bağlar Mah. İnönü Cad. No: 12, Hilvan / Şanlıurfa",
      district: "Hilvan",
      city: "Şanlıurfa",
      coordinates: { lat: 37.5840, lng: 38.9950 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 92,
      services: [
        { id: "srv_ph_1", name: "Prestij Saç Kesimi", durationMinutes: 30, price: 200, description: "Saç kesimi ve yıkama", category: "HAIRCUT" },
        { id: "srv_ph_2", name: "Sakal Tıraşı & Losyon", durationMinutes: 15, price: 120, description: "Ustura tıraşı", category: "BEARD" },
      ],
      employees: [
        { id: "emp_ph_1", name: "Cemal Usta", title: "Baş Berber", phone: "05438886317", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_ph_1", "srv_ph_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Orhan Bey", rating: 5, text: "Hilvan'da en memnun kaldığımız berber salonu.", service: "Prestij Saç Kesimi" },
      ],
    },

    // 18. BOZOVA - Fırat Erkek Kuaförü Bozova
    {
      id: "biz_firat_bozova",
      ownerId: "user_bozova_owner",
      ownerName: "Nuri Usta",
      ownerPhone: "05439996318",
      ownerEmail: "nuri@firatbozova.com",
      name: "Fırat Erkek Kuaförü Bozova",
      category: "Erkek Kuaförü & Berber",
      description: "Bozova Gölbaşı Mahallesi Baraj Yolu Caddesi'nde samimi ortamda ustalıkla saç ve sakal tasarımı.",
      phone: "04147116318",
      email: "info@firatbozova.com",
      address: "Gölbaşı Mah. Baraj Yolu Cad. No: 5, Bozova / Şanlıurfa",
      district: "Bozova",
      city: "Şanlıurfa",
      coordinates: { lat: 37.3620, lng: 38.5280 },
      logo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 78,
      services: [
        { id: "srv_fb_1", name: "Bozova Usta Saç Kesimi", durationMinutes: 25, price: 190, description: "Yıkama ve fön", category: "HAIRCUT" },
        { id: "srv_fb_2", name: "Sakal Tıraşı", durationMinutes: 15, price: 110, description: "Klasik ustura", category: "BEARD" },
      ],
      employees: [
        { id: "emp_fb_1", name: "Nuri Usta", title: "Baş Usta", phone: "05439996318", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_fb_1", "srv_fb_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Bekir Acar", rating: 5, text: "Nuri Usta çok tecrübeli ve güler yüzlü bir esnaf.", service: "Bozova Usta Saç Kesimi" },
      ],
    },

    // 19. HALİLİYE / DEVTEŞTİ - Devteşti Yıldız Kuaför & Barber Salonu
    {
      id: "biz_devtesti_yildiz",
      ownerId: "user_devtesti_owner",
      ownerName: "Cihan Çoban (Devteşti Usta)",
      ownerPhone: "05441116319",
      ownerEmail: "cihan@devtestiberber.com",
      name: "Devteşti Yıldız Kuaför & Barber Salonu",
      category: "Erkek Kuaförü & Fade Tasarım",
      description: "Haliliye Devteşti Mahallesi Açıksu Caddesi üzerinde trend genç saç kesimleri, skin fade, buharlı ustura sakal ve cilt temizliği.",
      phone: "04143186319",
      email: "info@devtestiberber.com",
      address: "Devteşti Mah. Açıksu Cad. No: 48/B, Devteşti, Haliliye / Şanlıurfa",
      district: "Haliliye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1865, lng: 38.8160 },
      logo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 230,
      services: [
        { id: "srv_dy_1", name: "Devteşti Trend Fade Kesim", durationMinutes: 30, price: 230, description: "Makas ve makine sıfırlama, yıkama", category: "HAIRCUT" },
        { id: "srv_dy_2", name: "Buharlı Sıcak Havlu Sakal", durationMinutes: 20, price: 140, description: "Ustura ile milimetrik sakal çizgisi", category: "BEARD" },
        { id: "srv_dy_3", name: "Devteşti Full VIP Bakım", durationMinutes: 50, price: 390, description: "Saç kesimi, sakal tıraşı ve siyah maske", category: "COMBO" },
      ],
      employees: [
        { id: "emp_dy_1", name: "Cihan Çoban", title: "Baş Berber", phone: "05441116319", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_dy_1", "srv_dy_2", "srv_dy_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Mehmet Kaya", rating: 5, text: "Devteşti Açıksu caddesinde 1 numara. Cihan Usta fade konusunda çok başarılı.", service: "Devteşti Trend Fade Kesim" },
        { author: "Yusuf Aksoy", rating: 5, text: "Randevu aldım ve sıfır bekleme ile koltuğa oturdum. Salon çok temiz.", service: "Devteşti Full VIP Bakım" },
      ],
    },

    // 20. KARAKÖPRÜ / ŞENEVLER - Şenevler VIP Barber Studio
    {
      id: "biz_senevler_vip",
      ownerId: "user_senevler_owner",
      ownerName: "Emre Şen",
      ownerPhone: "05442226320",
      ownerEmail: "emre@senevlerbarber.com",
      name: "Şenevler VIP Barber Studio",
      category: "VIP Bakım & Saç Tasarımı",
      description: "Karaköprü Şenevler Mahallesi 6140. Sokak'ta ferah stüdyo, profesyonel saç renklendirme, keratin ve damat bakımı.",
      phone: "04143496320",
      email: "info@senevlerbarber.com",
      address: "Şenevler Mah. 6140. Sokak No: 15/A, Şenevler, Karaköprü / Şanlıurfa",
      district: "Karaköprü",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1945, lng: 38.7885 },
      logo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 210,
      services: [
        { id: "srv_sv_1", name: "Şenevler VIP Saç Tasarımı", durationMinutes: 35, price: 290, description: "Yüz tipine uygun modern saç kesimi ve stil", category: "HAIRCUT" },
        { id: "srv_sv_2", name: "Studio Sakal Bakımı & Yağ Masajı", durationMinutes: 20, price: 160, description: "Sıcak havlu, buhar ve besleyici sakal serumu", category: "BEARD" },
        { id: "srv_sv_3", name: "VIP Komple Bakım Paketi", durationMinutes: 60, price: 460, description: "Saç kesimi, sakal, kafa masajı ve gözenek bakımı", category: "COMBO" },
      ],
      employees: [
        { id: "emp_sv_1", name: "Emre Şen", title: "Master Stylist", phone: "05442226320", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_sv_1", "srv_sv_2", "srv_sv_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Ahmet Doğan", rating: 5, text: "Şenevler'in en kaliteli berberi. Randevu sistemi harika işliyor.", service: "Şenevler VIP Saç Tasarımı" },
      ],
    },

    // 21. EYYÜBİYE / HAŞİMİYE - Tarihi Haşimiye Ustura Berberi
    {
      id: "biz_hasimiye_tarihi",
      ownerId: "user_hasimiye_owner",
      ownerName: "Usta Kadir Güneş",
      ownerPhone: "05443336321",
      ownerEmail: "kadir@hasimiyeberber.com",
      name: "Tarihi Haşimiye Ustura Berberi",
      category: "Geleneksel Ustura & Berber",
      description: "Eyyübiye Haşimiye Meydanı Çarşı içi 12. Sokak'ta otantik Urfa berber kültürü, el yapımı sıcak köpüklü ustura tıraşı ve mırra ikramı.",
      phone: "04142166321",
      email: "info@hasimiyeberber.com",
      address: "Haşimiye Meydanı Çarşı İçi No: 8, Eyyübiye / Şanlıurfa",
      district: "Eyyübiye",
      city: "Şanlıurfa",
      coordinates: { lat: 37.1492, lng: 38.7915 },
      logo: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1200&auto=format&fit=crop&q=80",
      rating: 4.9,
      reviewCount: 260,
      services: [
        { id: "srv_hm_1", name: "Geleneksel Haşimiye Saç Kesimi", durationMinutes: 25, price: 210, description: "Makas ve tarak ustalığı ile nostaljik kesim", category: "HAIRCUT" },
        { id: "srv_hm_2", name: "Köpüklü Sıcak Ustura Sakal Tıraşı", durationMinutes: 20, price: 130, description: "Geleneksel tas köpüğü ve sıcak havlu masajı", category: "BEARD" },
        { id: "srv_hm_3", name: "Tarihi Urfa Damat Paketi", durationMinutes: 60, price: 650, description: "Geleneksel damat hazırlığı, saç, sakal, cilt bakımı", category: "COMBO" },
      ],
      employees: [
        { id: "emp_hm_1", name: "Kadir Güneş", title: "Kıdemli Usta", phone: "05443336321", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_hm_1", "srv_hm_2", "srv_hm_3"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Cihat Yağmuresen", rating: 5, text: "Haşimiye Meydanı'nda nostaljik ve efsane bir tıraş deneyimi. Kadir Usta'nın ustalığı tartışılamaz.", service: "Köpüklü Sıcak Ustura Sakal Tıraşı" },
      ],
    },

    // 22. HALFETİ - Fırat İncisi Erkek Kuaförü Halfeti
    {
      id: "biz_halfeti_incisi",
      ownerId: "user_halfeti_owner",
      ownerName: "Mahmut Çiçek",
      ownerPhone: "05444446322",
      ownerEmail: "mahmut@halfetiberber.com",
      name: "Fırat İncisi Erkek Kuaförü Halfeti",
      category: "Erkek Kuaförü & Berber",
      description: "Halfeti Şimaliye Mahallesi Sahil Yolu No: 14'te Fırat nehri manzarası eşliğinde modern saç kesimi ve sakal bakımı.",
      phone: "04147516322",
      email: "info@halfetiberber.com",
      address: "Şimaliye Mah. Sahil Yolu Cad. No: 14, Halfeti / Şanlıurfa",
      district: "Halfeti",
      city: "Şanlıurfa",
      coordinates: { lat: 37.2480, lng: 37.8680 },
      logo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=200&auto=format&fit=crop&q=80",
      coverImage: "https://images.unsplash.com/photo-1517832606589-7629c3397143?w=1200&auto=format&fit=crop&q=80",
      rating: 4.8,
      reviewCount: 114,
      services: [
        { id: "srv_hi_1", name: "Halfeti Özel Saç Kesimi", durationMinutes: 30, price: 220, description: "Modern kesim ve fön", category: "HAIRCUT" },
        { id: "srv_hi_2", name: "Buharlı Sakal Bakımı", durationMinutes: 15, price: 130, description: "Sıcak havlu ve ustura", category: "BEARD" },
      ],
      employees: [
        { id: "emp_hi_1", name: "Mahmut Çiçek", title: "Baş Usta", phone: "05444446322", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", servicesOffered: ["srv_hi_1", "srv_hi_2"], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
      ],
      reviews: [
        { author: "Sinan Polat", rating: 5, text: "Halfeti'de Fırat kenarında harika bir salon. Hizmet çok kaliteli.", service: "Halfeti Özel Saç Kesimi" },
      ],
    },
  ];

  // Insert all into db
  for (const b of realBarbersData) {
    // 1. Create Owner User
    db.users.set(b.ownerId, {
      id: b.ownerId,
      name: b.ownerName,
      phone: b.ownerPhone,
      email: b.ownerEmail,
      role: "BUSINESS_OWNER",
      businessId: b.id,
      passwordHash: "123456",
      avatar: b.logo,
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    });

    // 2. Create Business
    const biz: Business = {
      id: b.id,
      ownerId: b.ownerId,
      name: b.name,
      category: b.category,
      description: b.description,
      phone: b.phone,
      email: b.email,
      address: b.address,
      city: b.city,
      district: b.district,
      coordinates: b.coordinates,
      logo: b.logo,
      coverImage: b.coverImage,
      gallery: [
        b.coverImage,
        "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80",
      ],
      services: b.services,
      employees: b.employees,
      workingHours: defaultWorkingHours,
      quickReplies: [
        { id: `qr_${b.id}_1`, triggerQuestion: "Bugün randevu alabilir miyim?", answerText: `Merhaba! ${b.name} olarak gün içi randevularımız açıktır. BERBERO uygulaması üzerinden müsait saatlerimizi canlı seçip anında rezervasyon yapabilirsiniz.`, shortcutKeyword: "müsaitlik" },
        { id: `qr_${b.id}_2`, triggerQuestion: "Fiyat listeniz nedir?", answerText: `Saç kesimi ${b.services[0]?.price || 250}₺, Sakal tıraşı ${b.services[1]?.price || 150}₺'dir.`, shortcutKeyword: "fiyat" },
        { id: `qr_${b.id}_3`, triggerQuestion: "Adresiniz nerede?", answerText: `${b.address} adresindeyiz. Haritadan yol tarifi alabilirsiniz.`, shortcutKeyword: "adres" },
      ],
      isPublished: true,
      isOnboarded: true,
      onboardingStep: 10,
      rating: b.rating,
      reviewCount: b.reviewCount,
      createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    };
    db.businesses.set(b.id, biz);

    // 3. Add Reviews
    b.reviews.forEach((r, idx) => {
      const revId = `rev_${b.id}_${idx + 1}`;
      const rev: Review = {
        id: revId,
        businessId: b.id,
        businessName: b.name,
        customerId: "user_customer_1",
        customerName: r.author,
        customerAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
        rating: r.rating,
        comment: r.text,
        serviceName: r.service,
        createdAt: new Date(Date.now() - (idx + 1) * 86400000 * 3).toISOString(),
      };
      db.reviews.set(revId, rev);
    });
  }

  // Sample Appointments
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const appt1: Appointment = {
    id: "apt_101",
    businessId: "biz_medo_kuafor",
    businessName: "Medo Erkek Kuaför Salonu (Mehmet Doğan)",
    customerId: customerId,
    customerName: "Mehmet Demir",
    customerPhone: "05413336363",
    customerEmail: "mehmet@musteri.com",
    employeeId: "emp_medo_1",
    employeeName: "Mehmet Doğan",
    serviceId: "srv_medo_1",
    serviceName: "Klasik & Modern Saç Kesimi",
    servicePrice: 250,
    serviceDuration: 30,
    date: yesterday,
    timeSlot: "14:30",
    status: "COMPLETED",
    notes: "Haliliye Gap Caddesi salonunda saç kesimi tamamlandı.",
    createdAt: new Date(Date.now() - 3600000 * 28).toISOString(),
  };

  const appt2: Appointment = {
    id: "apt_102",
    businessId: "biz_barber_korkmaz",
    businessName: "Barber Korkmaz Hair Studio",
    customerId: customerId,
    customerName: "Mehmet Demir",
    customerPhone: "05413336363",
    customerEmail: "mehmet@musteri.com",
    employeeId: "emp_bk_1",
    employeeName: "Kadir Korkmaz",
    serviceId: "srv_bk_3",
    serviceName: "Korkmaz VIP Combo",
    servicePrice: 450,
    serviceDuration: 55,
    date: today,
    timeSlot: "16:00",
    status: "CONFIRMED",
    notes: "Karaköprü Akbayır salonu randevusu.",
    createdAt: new Date().toISOString(),
  };

  db.appointments.set(appt1.id, appt1);
  db.appointments.set(appt2.id, appt2);

  // Sample Messages
  db.messages.push({
    id: "msg_1",
    businessId: "biz_medo_kuafor",
    customerId: customerId,
    customerName: "Mehmet Demir",
    senderRole: "CUSTOMER",
    senderName: "Mehmet Demir",
    text: "Medo ustam kolay gelsin, dünkü kesim için çok teşekkürler!",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
  });

  db.messages.push({
    id: "msg_2",
    businessId: "biz_medo_kuafor",
    customerId: customerId,
    customerName: "Mehmet Demir",
    senderRole: "BUSINESS",
    senderName: "Mehmet Doğan",
    text: "Rica ederim Mehmet Bey, her zaman bekleriz, sıhhatler olsun!",
    timestamp: new Date(Date.now() - 3000000).toISOString(),
  });

  db.auditLogs.push({
    id: "log_init",
    timestamp: new Date().toISOString(),
    action: "SYSTEM_BOOTSTRAP",
    userId: "system",
    role: "SYSTEM",
    details: "BERBERO veritabanı ve Şanlıurfa berberleri yüklendi.",
  });
}

// Authentication Helpers & Middleware
function createToken(userId: string): string {
  const token = `token_${crypto.randomUUID()}`;
  db.sessions.set(token, { userId, createdAt: Date.now() });
  saveDB();
  return token;
}

function getAuthUser(req: Request): (User & { passwordHash: string }) | null {
  const authHeader = req.headers.authorization || req.headers["x-auth-token"];
  if (!authHeader) return null;

  const token = typeof authHeader === "string" ? authHeader.replace("Bearer ", "").trim() : "";
  const session = db.sessions.get(token);
  if (!session) return null;

  const user = db.users.get(session.userId);
  return user || null;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Oturum açmanız gerekiyor. Lütfen giriş yapınız." });
  }
  (req as any).user = user;
  next();
}

function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as User;
    if (!user) {
      return res.status(401).json({ error: "Yetkilendirme başarısız." });
    }
    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        error: `403 Yasak: Yetkiniz (${user.role}) bu işlem veya panele erişmek için yetersiz.`,
        requiredRoles: allowedRoles,
        userRole: user.role,
      });
    }
    next();
  };
}

// ----------------------------------------------------
// AUTH ROUTES
// ----------------------------------------------------

app.post("/api/auth/login", (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ error: "E-posta/Telefon ve şifre zorunludur." });
  }

  const cleanIdent = identifier.trim().toLowerCase();

  let matchedUser: (User & { passwordHash: string }) | undefined;
  for (const user of db.users.values()) {
    if (user.email.toLowerCase() === cleanIdent || user.phone === identifier.trim()) {
      matchedUser = user;
      break;
    }
  }

  if (!matchedUser) {
    return res.status(401).json({ error: "Girdiğiniz e-posta/telefon veya şifre hatalı." });
  }

  if (matchedUser.passwordHash !== password) {
    return res.status(401).json({ error: "Girdiğiniz şifre hatalı. Lütfen tekrar deneyin." });
  }

  const token = createToken(matchedUser.id);

  let redirectUrl = "/";
  let business: Business | null = null;

  if (matchedUser.role === "SUPER_ADMIN") {
    redirectUrl = "/admin";
  } else if (matchedUser.role === "BUSINESS_OWNER") {
    if (matchedUser.businessId) {
      business = db.businesses.get(matchedUser.businessId) || null;
      if (business && !business.isOnboarded) {
        redirectUrl = "/business/onboarding";
      } else {
        redirectUrl = "/business/dashboard";
      }
    } else {
      redirectUrl = "/business/onboarding";
    }
  } else if (matchedUser.role === "EMPLOYEE") {
    if (matchedUser.businessId) {
      business = db.businesses.get(matchedUser.businessId) || null;
    }
    redirectUrl = "/business/dashboard";
  } else {
    redirectUrl = "/";
  }

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: "USER_LOGIN",
    userId: matchedUser.id,
    role: matchedUser.role,
    details: `${matchedUser.name} (${matchedUser.email}) sisteme giriş yaptı.`,
  });
  saveDB();

  const { passwordHash, ...safeUser } = matchedUser;

  res.json({
    token,
    user: safeUser,
    business,
    redirectUrl,
    message: "Giriş başarılı.",
  });
});

app.post("/api/auth/register-customer", (req, res) => {
  const { name, phone, email, password, confirmPassword } = req.body;

  if (!name || !phone || !email || !password) {
    return res.status(400).json({ error: "Tüm alanları doldurmanız gerekmektedir." });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Şifreler birbiriyle uyuşmuyor." });
  }

  const cleanEmail = email.trim().toLowerCase();
  for (const user of db.users.values()) {
    if (user.email.toLowerCase() === cleanEmail) {
      return res.status(400).json({ error: "Bu e-posta adresi ile zaten bir hesap mevcut." });
    }
  }

  const userId = `user_cust_${Date.now()}`;
  const newUser: User & { passwordHash: string } = {
    id: userId,
    name: name.trim(),
    phone: phone.trim(),
    email: cleanEmail,
    role: "CUSTOMER",
    passwordHash: password,
    avatar: `https://images.unsplash.com/photo-${1534528741775 + Math.floor(Math.random() * 1000)}?w=150&auto=format&fit=crop&q=80`,
    createdAt: new Date().toISOString(),
  };

  db.users.set(userId, newUser);
  const token = createToken(userId);

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: "CUSTOMER_REGISTER",
    userId: userId,
    role: "CUSTOMER",
    details: `Yeni müşteri kaydı: ${newUser.name} (${newUser.email})`,
  });
  saveDB();

  const { passwordHash: _, ...safeUser } = newUser;

  res.json({
    token,
    user: safeUser,
    redirectUrl: "/",
    message: "Müşteri hesabınız başarıyla oluşturuldu.",
  });
});

app.post("/api/auth/register-business", (req, res) => {
  const { name, phone, email, password, businessName } = req.body;

  if (!name || !phone || !email || !password || !businessName) {
    return res.status(400).json({ error: "Yetkili Adı, Telefon, E-posta, Şifre ve İşletme Adı zorunludur." });
  }

  const cleanEmail = email.trim().toLowerCase();
  for (const user of db.users.values()) {
    if (user.email.toLowerCase() === cleanEmail) {
      return res.status(400).json({ error: "Bu e-posta adresi ile zaten bir hesap kayıtlı." });
    }
  }

  const ownerId = `user_biz_${Date.now()}`;
  const businessId = `biz_${Date.now()}`;

  const newBusiness: Business = {
    id: businessId,
    ownerId: ownerId,
    name: businessName.trim(),
    category: "Erkek Kuaförü & Berber",
    description: "",
    phone: phone.trim(),
    email: cleanEmail,
    address: "",
    city: "Şanlıurfa",
    district: "Haliliye",
    coordinates: { lat: 37.1674, lng: 38.7955 },
    logo: "",
    coverImage: "",
    gallery: [],
    services: [
      { id: `srv_${Date.now()}_1`, name: "Klasik Saç Kesimi", durationMinutes: 30, price: 250, description: "Yıkama ve fön dahil", category: "HAIRCUT" },
      { id: `srv_${Date.now()}_2`, name: "Sıcak Havlu Sakal Tıraşı", durationMinutes: 20, price: 150, description: "Sıcak havlu ile ustura tıraşı", category: "BEARD" },
    ],
    employees: [
      { id: `emp_${Date.now()}`, userId: ownerId, name: name.trim(), title: "İşletme Sahibi & Baş Berber", phone: phone.trim(), avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", servicesOffered: [], workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
    ],
    workingHours: defaultWorkingHours,
    quickReplies: [
      { id: `qr_${Date.now()}_1`, triggerQuestion: "Bugün müsait misiniz?", answerText: "Evet, müsait saatlerimiz için online randevu alabilirsiniz.", shortcutKeyword: "müsaitlik" },
    ],
    isPublished: false,
    isOnboarded: false,
    onboardingStep: 1,
    rating: 5.0,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
  };

  const newUser: User & { passwordHash: string } = {
    id: ownerId,
    name: name.trim(),
    phone: phone.trim(),
    email: cleanEmail,
    role: "BUSINESS_OWNER",
    businessId: businessId,
    passwordHash: password,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    createdAt: new Date().toISOString(),
  };

  db.businesses.set(businessId, newBusiness);
  db.users.set(ownerId, newUser);
  const token = createToken(ownerId);

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: "BUSINESS_REGISTER",
    userId: ownerId,
    role: "BUSINESS_OWNER",
    details: `Yeni işletme kaydı: ${businessName} - Sahibi: ${name}`,
  });
  saveDB();

  const { passwordHash: _, ...safeUser } = newUser;

  res.json({
    token,
    user: safeUser,
    business: newBusiness,
    redirectUrl: "/business/onboarding",
    message: "İşletme hesabınız oluşturuldu.",
  });
});

app.get("/api/auth/me", (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Geçerli bir oturum bulunamadı." });
  }

  let business: Business | null = null;
  if (user.businessId) {
    business = db.businesses.get(user.businessId) || null;
  }

  const { passwordHash, ...safeUser } = user;
  res.json({
    user: safeUser,
    business,
  });
});

app.post("/api/auth/logout", (req, res) => {
  const authHeader = req.headers.authorization || req.headers["x-auth-token"];
  if (authHeader) {
    const token = typeof authHeader === "string" ? authHeader.replace("Bearer ", "").trim() : "";
    db.sessions.delete(token);
    saveDB();
  }
  res.json({ success: true, message: "Oturum başarıyla sonlandırıldı." });
});

// ----------------------------------------------------
// BUSINESS MANAGEMENT & REVIEWS
// ----------------------------------------------------

app.get("/api/business/current", requireAuth, requireRole(["BUSINESS_OWNER", "EMPLOYEE"]), (req, res) => {
  const user = (req as any).user as User;
  if (!user.businessId) {
    return res.status(404).json({ error: "Kullanıcıya atanmış bir işletme bulunamadı." });
  }

  const business = db.businesses.get(user.businessId);
  if (!business) {
    return res.status(404).json({ error: "İşletme kaydı bulunamadı." });
  }

  res.json({ business });
});

app.post("/api/business/onboarding/step", requireAuth, requireRole(["BUSINESS_OWNER"]), (req, res) => {
  const user = (req as any).user as User;
  if (!user.businessId) return res.status(400).json({ error: "İşletme kimliği eksik." });

  const business = db.businesses.get(user.businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  const { step, data } = req.body;
  if (!step || !data) return res.status(400).json({ error: "Adım ve veri gereklidir." });

  if (data.name) business.name = data.name;
  if (data.category) business.category = data.category;
  if (data.description !== undefined) business.description = data.description;
  if (data.phone) business.phone = data.phone;
  if (data.email) business.email = data.email;
  if (data.address !== undefined) business.address = data.address;
  if (data.city) business.city = data.city;
  if (data.district) business.district = data.district;
  if (data.coordinates) business.coordinates = data.coordinates;
  if (data.logo !== undefined) business.logo = data.logo;
  if (data.coverImage !== undefined) business.coverImage = data.coverImage;
  if (data.gallery) business.gallery = data.gallery;
  if (data.services) business.services = data.services;
  if (data.employees) business.employees = data.employees;
  if (data.workingHours) business.workingHours = data.workingHours;
  if (data.quickReplies) business.quickReplies = data.quickReplies;

  business.onboardingStep = Math.max(business.onboardingStep, step + 1);
  db.businesses.set(business.id, business);
  saveDB();

  res.json({ success: true, business, message: `Adım ${step} başarıyla kaydedildi.` });
});

app.post("/api/business/onboarding/publish", requireAuth, requireRole(["BUSINESS_OWNER"]), (req, res) => {
  const user = (req as any).user as User;
  if (!user.businessId) return res.status(400).json({ error: "İşletme kimliği eksik." });

  const business = db.businesses.get(user.businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  business.isOnboarded = true;
  business.isPublished = true;
  business.onboardingStep = 10;
  db.businesses.set(business.id, business);

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: "BUSINESS_PUBLISHED",
    userId: user.id,
    role: user.role,
    details: `${business.name} işletmesi canlıya alındı.`,
  });
  saveDB();

  res.json({ success: true, business, message: "İşletmeniz yayınlandı!" });
});

app.put("/api/business/update", requireAuth, requireRole(["BUSINESS_OWNER"]), (req, res) => {
  const user = (req as any).user as User;
  if (!user.businessId) return res.status(400).json({ error: "İşletme kimliği eksik." });

  const business = db.businesses.get(user.businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  const updates = req.body;
  Object.assign(business, updates, { id: business.id, ownerId: business.ownerId });
  db.businesses.set(business.id, business);
  saveDB();

  res.json({ success: true, business, message: "İşletme bilgileri güncellendi." });
});

app.get("/api/business/appointments", requireAuth, requireRole(["BUSINESS_OWNER", "EMPLOYEE"]), (req, res) => {
  const user = (req as any).user as User;
  const businessId = user.businessId;
  if (!businessId) return res.json({ appointments: [] });

  const list: Appointment[] = [];
  for (const appt of db.appointments.values()) {
    if (appt.businessId === businessId) {
      list.push(appt);
    }
  }

  list.sort((a, b) => new Date(`${b.date}T${b.timeSlot}`).getTime() - new Date(`${a.date}T${a.timeSlot}`).getTime());
  res.json({ appointments: list });
});

app.patch("/api/business/appointments/:id", requireAuth, requireRole(["BUSINESS_OWNER", "EMPLOYEE"]), (req, res) => {
  const user = (req as any).user as User;
  const { id } = req.params;
  const { status } = req.body;

  const appt = db.appointments.get(id);
  if (!appt) return res.status(404).json({ error: "Randevu bulunamadı." });

  if (appt.businessId !== user.businessId) {
    return res.status(403).json({ error: "Bu randevuyu güncelleme yetkiniz yok." });
  }

  appt.status = status;
  db.appointments.set(id, appt);
  saveDB();

  res.json({ success: true, appointment: appt, message: `Randevu durumu güncellendi: ${status}` });
});

app.get("/api/business/reviews", requireAuth, requireRole(["BUSINESS_OWNER", "EMPLOYEE"]), (req, res) => {
  const user = (req as any).user as User;
  const businessId = user.businessId;
  if (!businessId) return res.json({ reviews: [] });

  const list: Review[] = [];
  for (const rev of db.reviews.values()) {
    if (rev.businessId === businessId) {
      list.push(rev);
    }
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ reviews: list });
});

// ----------------------------------------------------
// CUSTOMER & DISCOVERY & REVIEWS
// ----------------------------------------------------

// List barbers with recommendation score
app.get("/api/barbers", (req, res) => {
  const { query, city, category, sort } = req.query;

  let list = Array.from(db.businesses.values()).filter((b) => b.isPublished && b.isOnboarded);

  if (query && typeof query === "string") {
    const q = query.toLowerCase();
    list = list.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.district.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.services.some((s) => s.name.toLowerCase().includes(q))
    );
  }

  if (city && typeof city === "string" && city !== "Tümü") {
    list = list.filter((b) => b.city.toLowerCase() === city.toLowerCase());
  }

  if (category && typeof category === "string" && category !== "Tümü") {
    list = list.filter((b) => b.category.toLowerCase().includes(category.toLowerCase()));
  }

  // Recommendation score: (rating * 20) + (log10(reviews + 1) * 15)
  // Higher rating + more reviews = highest prominence
  const computeScore = (b: Business) => {
    const r = b.rating || 4.5;
    const count = b.reviewCount || 0;
    return r * 20 + Math.log10(count + 1) * 15;
  };

  if (sort === "rating") {
    list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else if (sort === "reviews") {
    list.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
  } else if (sort === "price_asc") {
    const minPrice = (b: Business) => Math.min(...(b.services.map((s) => s.price) || [9999]));
    list.sort((a, b) => minPrice(a) - minPrice(b));
  } else if (sort === "price_desc") {
    const minPrice = (b: Business) => Math.min(...(b.services.map((s) => s.price) || [0]));
    list.sort((a, b) => minPrice(b) - minPrice(a));
  } else {
    // Default: 'featured' by recommendation score
    list.sort((a, b) => computeScore(b) - computeScore(a));
  }

  res.json({ barbers: list });
});

app.get("/api/barbers/:id", (req, res) => {
  const business = db.businesses.get(req.params.id);
  if (!business) return res.status(404).json({ error: "Berber bulunamadı." });
  res.json({ barber: business });
});

// Create Customer Appointment
app.post("/api/appointments/create", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const { businessId, serviceId, employeeId, date, timeSlot, notes } = req.body;

  if (!businessId || !serviceId || !date || !timeSlot) {
    return res.status(400).json({ error: "İşletme, hizmet, tarih ve saat alanları zorunludur." });
  }

  const business = db.businesses.get(businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  const service = business.services.find((s) => s.id === serviceId);
  if (!service) return res.status(404).json({ error: "Seçilen hizmet bulunamadı." });

  let employeeName = "İlk Müsait Berber";
  if (employeeId) {
    const emp = business.employees.find((e) => e.id === employeeId);
    if (emp) employeeName = emp.name;
  }

  const apptId = `apt_${Date.now()}`;
  const newAppt: Appointment = {
    id: apptId,
    businessId: business.id,
    businessName: business.name,
    customerId: user.id,
    customerName: user.name,
    customerPhone: user.phone,
    customerEmail: user.email,
    employeeId: employeeId || "emp_auto",
    employeeName: employeeName,
    serviceId: service.id,
    serviceName: service.name,
    servicePrice: service.price,
    serviceDuration: service.durationMinutes,
    date,
    timeSlot,
    status: "CONFIRMED",
    notes: notes || "",
    createdAt: new Date().toISOString(),
  };

  db.appointments.set(apptId, newAppt);
  saveDB();

  res.json({ success: true, appointment: newAppt, message: "Randevunuz oluşturuldu ve onaylandı!" });
});

// Customer's Appointments (Private & Isolated)
app.get("/api/customer/appointments", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const list: Appointment[] = [];

  for (const appt of db.appointments.values()) {
    if (appt.customerId === user.id) {
      list.push(appt);
    }
  }

  list.sort((a, b) => new Date(`${b.date}T${b.timeSlot}`).getTime() - new Date(`${a.date}T${a.timeSlot}`).getTime());
  res.json({ appointments: list });
});

// Customer History & Visited Barbers Overview
app.get("/api/customer/history", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const userAppointments: Appointment[] = [];
  const visitedBusinessIds = new Set<string>();

  for (const appt of db.appointments.values()) {
    if (appt.customerId === user.id) {
      userAppointments.push(appt);
      visitedBusinessIds.add(appt.businessId);
    }
  }

  const visitedBusinesses: Business[] = [];
  visitedBusinessIds.forEach((bId) => {
    const b = db.businesses.get(bId);
    if (b) visitedBusinesses.push(b);
  });

  const userReviews: Review[] = [];
  for (const rev of db.reviews.values()) {
    if (rev.customerId === user.id) {
      userReviews.push(rev);
    }
  }

  res.json({
    appointments: userAppointments.sort((a, b) => new Date(`${b.date}T${b.timeSlot}`).getTime() - new Date(`${a.date}T${a.timeSlot}`).getTime()),
    visitedBusinesses,
    reviews: userReviews,
  });
});

// ----------------------------------------------------
// REVIEWS & RATING ENGINE
// ----------------------------------------------------

// Submit a Review & Rating
app.post("/api/reviews/create", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const { businessId, rating, comment, appointmentId, serviceName } = req.body;

  if (!businessId || !rating || !comment) {
    return res.status(400).json({ error: "İşletme, puan (1-5) ve yorum zorunludur." });
  }

  const numRating = Number(rating);
  if (isNaN(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: "Puan 1 ile 5 arasında olmalıdır." });
  }

  const business = db.businesses.get(businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  const reviewId = `rev_${Date.now()}`;
  const newReview: Review = {
    id: reviewId,
    businessId,
    businessName: business.name,
    customerId: user.id,
    customerName: user.name,
    customerAvatar: user.avatar,
    appointmentId,
    rating: numRating,
    comment: comment.trim(),
    serviceName: serviceName || "Saç & Sakal Bakımı",
    createdAt: new Date().toISOString(),
  };

  db.reviews.set(reviewId, newReview);

  // Recalculate Business Average Rating and Total Review Count
  const allBizReviews: Review[] = [];
  for (const rev of db.reviews.values()) {
    if (rev.businessId === businessId) {
      allBizReviews.push(rev);
    }
  }

  const totalReviews = (business.reviewCount || 0) + 1;
  const currentSum = (business.rating || 5.0) * (business.reviewCount || 0);
  const updatedRating = Math.min(5.0, Math.max(1.0, Number(((currentSum + numRating) / totalReviews).toFixed(1))));

  business.rating = updatedRating;
  business.reviewCount = totalReviews;
  db.businesses.set(businessId, business);

  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: "REVIEW_CREATED",
    userId: user.id,
    role: user.role,
    details: `${user.name}, ${business.name} işletmesine ${numRating}⭐ verdi: "${comment.slice(0, 30)}..."`,
  });

  saveDB();

  res.json({
    success: true,
    review: newReview,
    updatedBusinessRating: business.rating,
    updatedBusinessReviewCount: business.reviewCount,
    message: "Değerlendirmeniz ve yorumunuz başarıyla kaydedildi. İşletme puanı güncellendi!",
  });
});

// Get Reviews for Business
app.get("/api/reviews/business/:businessId", (req, res) => {
  const { businessId } = req.params;
  const list: Review[] = [];

  for (const rev of db.reviews.values()) {
    if (rev.businessId === businessId) {
      list.push(rev);
    }
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ reviews: list });
});

// Get My Reviews (Customer)
app.get("/api/reviews/my-reviews", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const list: Review[] = [];

  for (const rev of db.reviews.values()) {
    if (rev.customerId === user.id) {
      list.push(rev);
    }
  }

  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ reviews: list });
});

// ----------------------------------------------------
// MESSAGING & CHAT
// ----------------------------------------------------

app.get("/api/messages/:businessId", requireAuth, (req, res) => {
  const user = (req as any).user as User;
  const { businessId } = req.params;

  let filtered: Message[] = [];
  if (user.role === "BUSINESS_OWNER" || user.role === "EMPLOYEE") {
    const customerId = req.query.customerId as string;
    filtered = db.messages.filter((m) => m.businessId === businessId && (!customerId || m.customerId === customerId));
  } else {
    filtered = db.messages.filter((m) => m.businessId === businessId && m.customerId === user.id);
  }

  res.json({ messages: filtered });
});

app.post("/api/messages/send", requireAuth, async (req, res) => {
  const user = (req as any).user as User;
  const { businessId, text, targetCustomerId } = req.body;

  if (!businessId || !text) {
    return res.status(400).json({ error: "İşletme ve mesaj içeriği gereklidir." });
  }

  const business = db.businesses.get(businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  const isCustomer = user.role === "CUSTOMER";
  const customerId = isCustomer ? user.id : targetCustomerId || "user_customer_1";
  const customerName = isCustomer ? user.name : "Müşteri";

  const newMsg: Message = {
    id: `msg_${Date.now()}`,
    businessId,
    customerId,
    customerName,
    senderRole: isCustomer ? "CUSTOMER" : "BUSINESS",
    senderName: user.name,
    text,
    timestamp: new Date().toISOString(),
  };

  db.messages.push(newMsg);

  let autoReplyMsg: Message | null = null;
  if (isCustomer) {
    const textLower = text.toLowerCase();
    const matchedReply = business.quickReplies.find(
      (qr) =>
        textLower.includes(qr.shortcutKeyword.toLowerCase()) ||
        textLower.includes(qr.triggerQuestion.toLowerCase()) ||
        (qr.shortcutKeyword === "müsaitlik" && (textLower.includes("müsait") || textLower.includes("randevu") || textLower.includes("boş mu"))) ||
        (qr.shortcutKeyword === "fiyat" && (textLower.includes("fiyat") || textLower.includes("ücret") || textLower.includes("kaç tl"))) ||
        (qr.shortcutKeyword === "otopark" && textLower.includes("otopark"))
    );

    if (matchedReply) {
      autoReplyMsg = {
        id: `msg_${Date.now() + 1}`,
        businessId,
        customerId,
        customerName,
        senderRole: "BUSINESS",
        senderName: `${business.name} (Otomatik Yanıt)`,
        text: matchedReply.answerText,
        timestamp: new Date(Date.now() + 500).toISOString(),
        isQuickReply: true,
      };
      db.messages.push(autoReplyMsg);
    }
  }

  saveDB();
  res.json({ success: true, message: newMsg, autoReply: autoReplyMsg });
});

// AI Barber Query ("Berberini arama, uygulamadan sor")
app.post("/api/ai/ask-barber", async (req, res) => {
  const { question, userCity } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Soru metni gereklidir." });
  }

  const allBarbers = Array.from(db.businesses.values()).filter((b) => b.isPublished && b.isOnboarded);
  const barbersSummary = allBarbers.map((b) => ({
    id: b.id,
    name: b.name,
    city: b.city,
    district: b.district,
    services: b.services.map((s) => `${s.name} (${s.price}₺, ${s.durationMinutes}dk)`),
    rating: b.rating,
    reviewCount: b.reviewCount,
    phone: b.phone,
  }));

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Sen BERBERO uygulamasının Şanlıurfa berber ve kuaför asistanısın. Slogan: "BERBERO: Berberini arama. Uygulamadan sor."
Kullanıcı sorusu: "${question}"
Kullanıcı Şehri/İlçesi: "${userCity || "Şanlıurfa"}"
Şanlıurfa genelindeki onaylı berberlerimiz, puanları ve fiyatları:
${JSON.stringify(barbersSummary, null, 2)}

Lütfen kullanıcıya samimi, saygılı, Urfa esnafı sıcaklığıyla ve net bir Türkçe ile yanıt ver. Berber önerisi yapıyorsan işletme adını, ilçesini (Haliliye, Karaköprü, Eyyübiye vb.), puanını ve fiyatını belirt. BERBERO üzerinden hemen randevu alabileceğini hatırlat.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      return res.json({ answer: response.text });
    } catch (err: any) {
      console.error("Gemini AI API Error:", err?.message);
    }
  }

  const q = question.toLowerCase();
  let fallbackAnswer = "";
  if (q.includes("haliliye") || q.includes("bahçelievler") || q.includes("karizma")) {
    fallbackAnswer = "Şanlıurfa Haliliye / Bahçelievler bölgesinde en çok tercih edilen ve öne çıkan berberimiz **Urfa Karizma Erkek Kuaförü** (4.9 ⭐, 214 yorum). Saç kesimi 250₺, sıcak havlu sakal tıraşı 150₺. BERBERO'dan hemen randevu alabilirsiniz!";
  } else if (q.includes("karaköprü") || q.includes("atakent") || q.includes("vip")) {
    fallbackAnswer = "Karaköprü Atakent'te **Karaköprü Modern VIP Barber** (4.8 ⭐) hizmet veriyor. Premium saç kesimi 300₺. Müsait saatleri BERBERO'dan canlı seçebilirsiniz.";
  } else if (q.includes("eyyübiye") || q.includes("balıklıgöl") || q.includes("çarşı")) {
    fallbackAnswer = "Eyyübiye Haşimiye Meydanı civarında **Balıklıgöl Usta Erkek Kuaförü** (4.9 ⭐) geleneksel ustura tıraşı ve saç kesimi (200₺) sunmaktadır.";
  } else if (q.includes("siverek")) {
    fallbackAnswer = "Siverek merkezde **Siverek Lider Erkek Kuaförü** (4.7 ⭐) modern fade ve saç-sakal tasarımıyla hizmet vermektedir.";
  } else if (q.includes("fiyat") || q.includes("ücret") || q.includes("kaç")) {
    fallbackAnswer = "Şanlıurfa berberlerimizde saç kesimi ortalama 200₺ - 300₺, sıcak havlu sakal tıraşı 120₺ - 180₺, full bakım kombo paketleri 400₺ civarındadır.";
  } else {
    fallbackAnswer = `Merhaba! BERBERO platformunda Şanlıurfa genelindeki ${allBarbers.length} onaylı berberimiz hizmetinizdedir. İstediğiniz berberi arayabilir, puan ve yorumlarını inceleyip anında randevu alabilirsiniz.`;
  }

  res.json({ answer: fallbackAnswer });
});

// ----------------------------------------------------
// SUPER ADMIN ROUTES
// ----------------------------------------------------

app.get("/api/admin/overview", requireAuth, requireRole(["SUPER_ADMIN"]), (req, res) => {
  const users = Array.from(db.users.values()).map(({ passwordHash, ...u }) => u);
  const businesses = Array.from(db.businesses.values());
  const appointments = Array.from(db.appointments.values());
  const reviews = Array.from(db.reviews.values());

  const totalRevenue = appointments.reduce((sum, a) => sum + (a.status === "COMPLETED" || a.status === "CONFIRMED" ? a.servicePrice : 0), 0);

  res.json({
    stats: {
      totalUsers: users.length,
      totalBusinesses: businesses.length,
      totalAppointments: appointments.length,
      totalReviews: reviews.length,
      totalRevenue,
      activeCustomers: users.filter((u) => u.role === "CUSTOMER").length,
      pendingApprovals: businesses.filter((b) => !b.isPublished).length,
    },
    users,
    businesses,
    reviews,
    auditLogs: db.auditLogs.slice(-20).reverse(),
  });
});

app.post("/api/admin/toggle-business-publish", requireAuth, requireRole(["SUPER_ADMIN"]), (req, res) => {
  const { businessId, isPublished } = req.body;
  const business = db.businesses.get(businessId);
  if (!business) return res.status(404).json({ error: "İşletme bulunamadı." });

  business.isPublished = isPublished;
  db.businesses.set(businessId, business);
  saveDB();

  res.json({ success: true, business, message: `İşletme durumu ${isPublished ? "Yayında" : "Gizlendi"} olarak güncellendi.` });
});

// ----------------------------------------------------
// INITIALIZE & START
// ----------------------------------------------------

loadDB();

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BERBERO Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
