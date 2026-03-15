import { Injectable } from '@angular/core';
import { Camera, CameraPhoto, CameraResultType, CameraSource, Photo } from '@capacitor/camera'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Preferences } from '@capacitor/preferences';
import { Foto } from '../models/foto.interface';



@Injectable({
  providedIn: 'root',
})
export class FotoService {
  //Arreglo para almacenar las fotos
  public fotos: Foto[] = [];
  private PHOTO_STORAGE: string = 'fotos';

  constructor() { }

  public async addNewToGallery() {
    // Proceso para tomar una foto
    const fotoCapturada = await Camera.getPhoto({
      resultType: CameraResultType.Uri,
      source: CameraSource.Camera,
      quality: 100
    });

    /*this.fotos.unshift({
      filepath: "foto_",
      webviewPath: fotoCapturada.webPath
    });*/

    const savedImageFile = await this.savePicture(fotoCapturada);
    this.fotos.unshift(savedImageFile);

    await Preferences.set({
      key: this.PHOTO_STORAGE,
      value: JSON.stringify(this.fotos)
    });
  }

  public async savePicture(cameraPhoto: CameraPhoto) {
    // Convertir la foto a base64
    const base64Data = await this.readAsBase64(cameraPhoto);
    // Escribir el archivo al sistema de archivos
    const fileName = new Date().getTime() + '.jpeg';
    const savedFile = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Data
    })

    return {
      filepath: fileName,
      webviewPath: cameraPhoto.webPath
    };
  }

  public async readAsBase64(cameraPhoto: CameraPhoto) {
    //Convertir blob a base64
    const response = await fetch(cameraPhoto.webPath!);
    const blob = await response.blob();

    return await this.convertBlobToBase64(blob) as string;
  }

  convertBlobToBase64 = (blob: Blob) => new Promise((resolve, reject) => {
    const reader = new FileReader;
    reader.onerror = reject;
    reader.onload = () => {
      resolve(reader.result);
    }
    reader.readAsDataURL(blob);
  });

  public async loadSaved(): Promise<void> {
    const listaFotos = await Preferences.get({ key: this.PHOTO_STORAGE });
    this.fotos = listaFotos.value ? JSON.parse(listaFotos.value) : [];

    for (const foto of this.fotos) {
      const readFile = await Filesystem.readFile({
        path: foto.filepath,
        directory: Directory.Data
      });

      foto.webviewPath = `data:image/jpeg;base64,${readFile.data}`;
    }
  }
}