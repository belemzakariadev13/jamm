import { Injectable } from '@nestjs/common';
import { extname } from 'path';
import { diskStorage } from 'multer';

@Injectable()
export class FilesUploadService {
  createMulterOptions() {
    return {
      storage: diskStorage({
        destination: './uploads', // Dossier pour stocker les fichiers
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          cb(null, file.fieldname + '-' + uniqueSuffix + extname(file.originalname));
        },
      }),
      storageStrategy: process.env.CLOUDINARY_SIGNED_UPLOAD === 'true' ? 'signed' : 'local',
      fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          cb(null, true);
        } else {
          cb(new Error('Only PDF and DOCX files are allowed!'), false);
        }
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    };
  }
}