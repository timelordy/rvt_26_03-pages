export const modelStatus = new Map([
  [1, "accepted"],
  [3, "received"],
  [4, "accepted"],
  [10, "received"],
  [11, "received"],
  [13, "received"],
  [15, "received"],
  [16, "received"],
  [18, "accepted"],
  [21, "received"],
  [22, "received"],
  [24, "received"],
  [26, "received"],
  [28, "received"],
  [30, "received"],
  [31, "received"],
  [35, "received"],
  [37, "received"],
  [39, "received"]
]);

// Статус самой работы задается при проверке. Вид стройки до получения модели условный.
export function siteState(id,assigned){
  if(!assigned)return 'free';
  return modelStatus.get(id)??'building';
}
export const stageLabels={
  free:'Участок свободен',building:'Подготовка участка',
  received:'Дом строится',corrected:'Дом готов к передаче',accepted:'Заказчик получил ключи от дома'
};
