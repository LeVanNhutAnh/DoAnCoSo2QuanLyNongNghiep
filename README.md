# Smart Farm Management System
# Hệ thống Quản lý Nông trại Thông minh

## Mô tả
Web App quản lý nông trại với các tính năng: quản lý khu vực/vườn, cây trồng, lịch mùa vụ, công việc, kho vật tư, truy xuất nguồn gốc và báo cáo.

## Tech Stack
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: ReactJS + Ant Design + Recharts
- **Auth**: JWT Token

## Cấu trúc Dự án
```
├── backend/          # FastAPI Backend
│   ├── app/
│   ├── requirements.txt
│   └── seed_data.py
└── frontend/         # ReactJS Frontend
    ├── src/
    └── package.json
```

## Cài đặt

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Tài khoản Demo
- Email: admin@farm.vn
- Password: admin123

## Tác giả
- Đồ án Cơ sở 2 - Quản lý Nông nghiệp
