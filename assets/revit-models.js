// Центр привязки для опубликованных моделей. Для 16 в IFC нет участка.
export const modelAnchors = new Map([
  [1,'polygon'], [3,'polygon'], [4,'polygon'], [10,'polygon'], [11,'polygon'], [13,'polygon'], [15,'polygon'],
  [16,'envelope'], [18,'polygon'], [21,'polygon'], [22,'polygon'], [24,'polygon'], [26,'polygon'], [28,'polygon'], [30,'polygon'], [31,'polygon'], [35,'polygon'], [37,'polygon'], [39,'polygon']
]);

// Габариты жилого корпуса в координатах GLB для файлов с отдельными постройками.
export const residentialBounds = new Map([
  [15,[[-5.375,0,-11.100],[6.300,7.043,1.600]]]
]);

// При общей перевыгрузке меняем версию одновременно для обзора, приближения и миниатюр.
export function modelVersion(id,kind){
  if(id===3&&(kind==='yard'||kind==='close-yard'))return 'bike1';
  if(id===28)return 'dec30a';
  if((id===15||id===22)&&(kind==='yard'||kind==='close-yard'))return 'dec30b';
  if(id===22)return 'ars22b';
  if(id===1||id===15||id===35)return 'dec29a';
  if(id===11||id===18||id===21)return 'dec28a';
  if(id===13||id===37)return 'amir1';
  if(id===26)return kind==='yard'?'stef26b':'stef26';
  if(id===4||id===39&&(kind==='yard'||kind==='close-yard'))return 'lawn2';
  return 'revitRGB1';
}
