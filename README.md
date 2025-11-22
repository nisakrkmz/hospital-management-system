# Hospital Management System (HMS)

Rails backend ve Next.js frontend ile doktor, hasta, randevu, departman ve hastane yönetimi sunan demo uygulama. Frontend tarafında Cypress ile kayıtlı senaryo ve ElevenLabs destekli sesli/altyazılı video üretimi için yardımcı scriptler bulunur.

## Teknoloji yığını
- Backend: Ruby on Rails 7.1, PostgreSQL, JWT tabanlı token üretimi (demo secret)
- Frontend: Next.js 16, React 19
- Test/otomasyon: Cypress 15 (frontend), RSpec (backend başlangıç noktası)
- Medya: ffmpeg, ElevenLabs TTS (`frontend/scripts/audio_worker.js`)

## Veri modeli (özet)
- Hospital `has_many :departments`
- Department `belongs_to :hospital`, `has_many :doctors`
- Doctor `belongs_to :department`, `has_many :appointments`, `has_many :patients through :appointments`
- Patient `has_many :appointments`, `has_many :doctors through :appointments`
- Appointment `belongs_to :doctor` ve `belongs_to :patient`, alanlar: `date`, `status`
- User basit giriş için `email`, `password_digest` (has_secure_password)

## Kurulum ve çalıştırma
### Ortak gereksinimler
- Ruby 3.2+, Rails 7.1+, Node.js 18+, PostgreSQL

### Backend (3001 önerilir)
```bash
cd backend
bundle install
rails db:create db:migrate db:seed
rails s -p 3001
```
API uçları (özet):
- `POST /api/v1/login`
- `GET/POST/PUT/DELETE /api/v1/hospitals`
- `GET/POST/PUT/DELETE /api/v1/departments`
- `GET/POST/PUT/DELETE /api/v1/doctors`
- `GET/POST/PUT/DELETE /api/v1/patients`
- `GET/POST/PUT/DELETE /api/v1/appointments`

### Frontend (3000)
```bash
cd frontend
npm install
npm run dev   # 3000
```
> Cypress testleri 3000’e bakar; port değiştirirseniz `cypress.config.js` içindeki `baseUrl`’i güncelleyin.

## Test ve otomasyon
- Frontend: `npm run cypress:open` veya `npm run cypress:run -- --spec cypress/e2e/frontend_endurance.cy.js`
- Backend: `bundle exec rspec` (spec eklenebilir)

## Video + ses + altyazı üretimi
Detaylı adımlar `frontend/README.md` içindedir. Kısa akış:
1) Frontend’i 3000’de çalıştırın: `npm run dev`
2) Cypress senaryosunu video + event log ile çalıştırın: `npm run cypress:run -- --spec cypress/e2e/frontend_endurance.cy.js`
3) `.env` içine `ELEVENLABS_API_KEY` koyun, sonra: `node scripts/audio_worker.js`
Çıktı: `frontend/media_output/narrated_frontend_endurance.mp4` (tempo için env: `SPEECH_STRETCH`, `TAIL_SILENCE_SECONDS`, `MIN_GAP_SECONDS`).
