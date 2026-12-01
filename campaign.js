export const chapters=[
  {name:'Школа после звонка',roman:'I',cover:'school',plan:'school-plan',story:'Собери семь страниц журнала и забери у директора ключ от двора.',rooms:['Класс','Столовая','Спортзал','Библиотека','Лаборатория','Информатика','Актовый зал','Крыло директора'],start:0,boss:'director',bossName:'Директор',ending:'Ключ от двора'},
  {name:'Внешний двор',roman:'II',cover:'yard-cover',plan:'yard-plan',story:'Собери три части пропуска. У сторожа на проходной есть карта от ворот.',rooms:['Футбольное поле','Турники','Теплица','Проходная'],start:8,boss:'warden',bossName:'Сторож',ending:'Карта от ворот'},
  {name:'Бесконечная подсобка',roman:'III',cover:'cellar-cover',plan:'cellar-plan',story:'Спустись под склад и найди настоящий журнал на подпольной бирже оценок.',rooms:['Склад инвентаря','Чёрная лестница','Архив ведомостей','Биржа оценок'],start:12,boss:'broker',bossName:'Букмекер',ending:'Настоящий журнал'}
];
export const rooms=chapters.flatMap(c=>c.rooms);
export const campaignLength=rooms.length;
export function chapterAt(level){return chapters.find(c=>level<c.start+c.rooms.length)||chapters.at(-1)}
export function isFinalRoom(level){const c=chapterAt(level);return level===c.start+c.rooms.length-1}
export const companions={2:{id:'athlete',name:'Спортсменка'},4:{id:'scholar',name:'Отличница'},6:{id:'quiet',name:'Тихоня'},7:{id:'bully',name:'Хулиган'}};
export const caseKind=level=>isFinalRoom(level)||(level+1)%4===0?'honors':'school';
export const cases={
  school:{name:'Кейс находок',icon:'case-blue',rolls:1,tokens:1},
  honors:{name:'Кейс отличника',icon:'case-gold',rolls:2,tokens:2}
};
