export type Language = 'EN' | 'HI';

export type ToolProps = {
  language: Language;
  onBack: () => void;
};

export type ToolId =
  | 'image-compress'
  | 'image-resize'
  | 'image-crop'
  | 'background-remover'
  | 'pdf-compress'
  | 'pdf-to-image'
  | 'jpg-to-pdf'
  | 'merge-pdf'
  | 'split-pdf';
