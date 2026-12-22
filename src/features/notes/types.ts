export interface NoteFolderItem {
  id: number;
  name: string;
  noteCount: number;
  updatedAt: string;
}

export interface NoteItem {
  id: number;
  folderId: number;
  title: string;
  content: string;
  updatedAt: string;
}
