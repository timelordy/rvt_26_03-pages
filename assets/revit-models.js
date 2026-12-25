// Центр привязки для опубликованных моделей. Для 13 подложка другого участка, для 16 в IFC нет участка.
export const modelAnchors = new Map([
  [1,'polygon'], [3,'polygon'], [4,'polygon'], [10,'polygon'], [13,'envelope'], [15,'polygon'],
  [16,'envelope'], [18,'polygon'], [24,'polygon'], [26,'polygon'], [30,'polygon'], [31,'polygon'], [35,'polygon'], [39,'polygon']
]);

// Габариты жилого корпуса в координатах GLB для файлов с отдельными постройками.
export const residentialBounds = new Map([
  [15,[[-5.375,0,-11.100],[6.300,7.043,1.600]]]
]);

// Для обновленного участка все виды получают одну версию, включая двор при приближении.
export function modelVersion(id,kind){
  if(id===1)return 'edu25';
  if(kind==='yard')return 'house1';
  if(kind==='close-yard')return '';
  if(id===16)return 'roof16a';
  if(id===35&&kind==='plot')return 'dec25plots';
  return 'skyglass1';
}
