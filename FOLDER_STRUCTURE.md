# TenantOS Folder Structure

This document explains the organization of files and folders in the TenantOS project.

## 📁 Folders

### `source-code/`
Contains all the application source code:
- `main.jsx` - Main React application component
- `style.css` - Application styles

### `database/`
Contains database-related files:
- `schema.prisma` - Database schema definition (tables, models, relationships)
- `dev.db` - SQLite development database file

### `build-output/`
Contains the production-ready files after building the project:
- Generated automatically when you run `npm run build`
- This folder is ignored by git (not tracked in version control)

### `node_modules/`
Contains all project dependencies (packages):
- Generated automatically when you run `npm install`
- This folder is ignored by git

## 📄 Configuration Files

- **package.json** - Project dependencies and scripts
- **vite.config.js** - Vite bundler configuration
- **tailwind.config.js** - Tailwind CSS configuration
- **postcss.config.js** - PostCSS configuration
- **.env** - Environment variables (database URL, secrets)
- **.gitignore** - Files to ignore in version control

## 📄 Application Files

- **index.html** - Entry HTML file
- **server.js** - Backend Express server

## 📄 Documentation

- **README.md** - Project overview
- **START_HERE.md** - Getting started guide
- **ARCHITECTURE.md** - Technical architecture details
- **FOLDER_STRUCTURE.md** - This file

## 📄 Deployment

- **compose.yaml** - Docker Compose configuration
- **vercel.example.json** - Vercel deployment example

## 🚀 Quick Commands

- `npm install` - Install dependencies
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run db` - Update database schema
