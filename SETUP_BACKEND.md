# คู่มือตั้งค่าระบบหลังบ้าน Verdra (Supabase + GitHub + Vercel)

ระบบหลังบ้านของเว็บนี้ใช้ **Supabase** (ฐานข้อมูล PostgreSQL + ระบบล็อกอิน Admin) ร่วมกับโค้ดเว็บเดิมบน **GitHub + Vercel** โดยไม่ต้องติดตั้ง Node.js หรือย้ายโฮสต์

---

## ขั้นตอนที่ 1: สร้างโปรเจกต์ Supabase (ฟรี)
1. ไปที่ https://supabase.com แล้วล็อกอินด้วย GitHub
2. กด **New Project** ตั้งชื่อโปรเจกต์ (เช่น `verdra-backend`) และตั้งรหัสผ่าน Database
3. เลือก Region เป็น **Southeast Asia (Singapore)** เพื่อความเร็วสูงสุดในไทย แล้วกด **Create new project**

---

## ขั้นตอนที่ 2: สร้างตารางฐานข้อมูล
1. ในหน้า Supabase Dashboard ให้ไปที่เมนู **SQL Editor** (ฝั่งซ้าย) -> กด **New query**
2. เปิดไฟล์ `supabase/setup.sql` ในโปรเจกต์นี้ ก๊อปปี้โค้ดทั้งหมดมาวางแล้วกด **Run**
   - ระบบจะสร้างตาราง `members`, `admin_users` และตั้งค่าความปลอดภัย (RLS + Permissions) ให้เรียบร้อย
   - หลังจากนั้นสามารถเพิ่มรายชื่อสมาชิกผ่านหน้า `admin.html` ได้เลย

---

## ขั้นตอนที่ 3: สร้างบัญชี Admin (เพิ่มได้หลายคน)
1. ไปที่เมนู **Authentication** -> **Users** -> กด **Add user** -> **Create new user**
2. ใส่อีเมลและรหัสผ่านของแอดมินที่ต้องการ แล้วกด **Create user** (ติ๊ก Auto Confirm User)
3. กลับไปที่ **SQL Editor** แล้วรันคำสั่งนี้เพื่อมอบสิทธิ์ Admin ให้กับอีเมลนั้น (เปลี่ยน `admin@example.com` เป็นอีเมลที่เพิ่งสร้าง):

```sql
insert into public.admin_users (user_id, email)
select id, email
from auth.users
where email = 'admin@example.com'
on conflict (user_id) do nothing;
```

> หากต้องการเพิ่มแอดมินหลายคนในอนาคต สามารถสร้าง User ใหม่ใน Authentication -> Users แล้วรัน SQL ด้านบนซ้ำด้วยอีเมลของคนนั้นได้เลย

> แนะนำ: ไปที่ **Authentication** -> **Sign In / Providers** (หรือ User Signups) แล้วปิด **Allow new users to sign up** เพื่อไม่ให้บุคคลภายนอกสมัครสมาชิกเองได้

---

## ขั้นตอนที่ 4: เชื่อมต่อเว็บกับ Supabase
1. ใน Supabase Dashboard ไปที่ **Project Settings** (รูปเฟือง) -> **API** (หรือ **Data API / API Keys**)
2. คัดลอกค่า 2 อย่าง:
   - **Project URL** (เช่น `https://xxxxxxxx.supabase.co`)
   - **anon / public key** (หรือ Publishable key)
3. เปิดไฟล์ `js/supabase-config.js` แล้วแทนที่ค่า:

```javascript
window.VERDRA_CONFIG = {
    SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
    SUPABASE_ANON_KEY: 'your-anon-public-key'
};
```

---

## ขั้นตอนที่ 5: อัปขึ้น GitHub และใช้งานจริง
1. Push โค้ดทั้งหมด (หรืออัปโหลดไฟล์ที่แก้ไข/สร้างใหม่) ขึ้น GitHub repository เดิม
2. Vercel จะ Deploy ให้อัตโนมัติภายในไม่กี่วินาที
3. เปิดหน้าหลังบ้านได้ที่ **`https://verdra.xyz/admin.html`** (หรือกดไอคอนรูปโล่บนแถบเมนูด้านบนขวาของหน้าแรก)
4. ล็อกอินด้วยอีเมลและรหัสผ่านแอดมินเพื่อ **เพิ่ม / แก้ไข / ลบ** สมาชิกได้ทันที!
