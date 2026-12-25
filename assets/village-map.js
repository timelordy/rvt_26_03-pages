import {modelStatus,siteState,stageLabels} from './model-status.js?v=life1';
import {modelAnchors} from './revit-models.js?v=edu25';

// React и данные дает основная карта: обе версии открывают одну и ту же карточку.
export function createVillageMap(React, Plan, data) {
  const h=React.createElement;
  const paths={
    day:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    evening:'M3 16h18M6 20h12M6 16a6 6 0 0 1 12 0M12 4v3M4 8l2 2M20 8l-2 2',
    night:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10ZM18 3v5m-2.5-2.5h5',
    labels:'M9 3 6 21M18 3l-3 18M4 9h17M3 15h17',
    play:'M6 4v16l13-8Z',pause:'M8 5v14m8-14v14',
    place:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0m-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
  };
  const icon=id=>h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',
    strokeWidth:id==='pause'?3:1.9,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[id]}));
  return function VillageMap(props){
    const [mode,setMode]=React.useState('3d');
    const [unavailable,setUnavailable]=React.useState(false);
    const [expanded,setExpanded]=React.useState(false);
    const [period,setPeriod]=React.useState('day');
    const [playing,setPlaying]=React.useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [showLabels,setLabels]=React.useState(true);
    const [loading,setLoading]=React.useState(true);
    const host=React.useRef(null), numbers=React.useRef(null), scene=React.useRef(null);
    const latest=React.useRef(props), expandButton=React.useRef(null);
    latest.current=props;
    const occupied=[...props.assignmentsByPlot.keys()].sort((a,b)=>a-b).join(',');
    React.useEffect(()=>{
      if(mode!=='3d')return;
      let active=true;
      const request=new AbortController();
      setLoading(true);
      function fallback(){
        if(!active)return;
        setUnavailable(true);setMode('plan');setExpanded(false);
      }
      import('./village-scene.js?v=walk2').then(async ({loadHouses,loadYards,mountVillage})=>{
        if(!active)return;
        const assignments=latest.current.assignmentsByPlot;
        const [houses,gardens]=await Promise.all([loadHouses(assignments,request.signal),loadYards(assignments,request.signal)]);
        if(!active)return;
        scene.current=mountVillage(host.current,numbers.current,data,houses,assignments,gardens,
          id=>latest.current.onSelect(id),fallback);
        scene.current.select(latest.current.selectedId);setLoading(false);
      }).catch(fallback);
      return ()=>{active=false;request.abort();scene.current?.destroy();scene.current=null;};
    },[mode,occupied]);
    React.useEffect(()=>{if(!loading)scene.current?.setPeriod(period);},[period,loading]);
    React.useEffect(()=>{if(!loading)scene.current?.setPlaying(playing);},[playing,loading]);
    React.useEffect(()=>{scene.current?.select(props.selectedId);},[props.selectedId]);
    React.useEffect(()=>{
      if(!expanded)return;
      const prev=document.body.style.overflow;
      document.body.style.overflow='hidden';
      const onKey=e=>{if(e.key==='Escape'){setExpanded(false);expandButton.current?.focus();}};
      window.addEventListener('keydown',onKey);
      return ()=>{window.removeEventListener('keydown',onKey);document.body.style.overflow=prev;};
    },[expanded]);
    const switchMode=value=>{setExpanded(false);setMode(value);};
    const toggle=h('div',{className:'vm-switch',role:'group','aria-label':'Вид карты'},
      ...[['3d','3D-макет'],['plan','План']].map(([value,label])=>
        h('button',{key:value,type:'button','aria-pressed':mode===value,disabled:value==='3d'&&unavailable,
          onClick:()=>switchMode(value)},label)));
    if(mode==='plan')return h('div',{className:'vm-plan'},
      h('div',{className:'vm-plan-tools'},unavailable&&h('span',{role:'status'},'Не удалось открыть 3D-макет. Дома можно посмотреть на плане.'),toggle),
      h(Plan,props));
    const plot=data.plots.find(p=>p.id===props.selectedId);
    const assigned=props.assignmentsByPlot.get(plot.id);
    const status=siteState(plot.id,Boolean(assigned));
    const caption=stageLabels[status]+(modelStatus.has(plot.id)&&!modelAnchors.has(plot.id)?', 3D готовится':'');
    const received=[...props.assignmentsByPlot.keys()].filter(id=>modelStatus.has(id)&&modelAnchors.has(id)).length;
    function approach(id){props.onSelect(id);scene.current?.select(id,true);}
    const button=(text,label,handler,extra={})=>h('button',{type:'button',title:label,'aria-label':label,onClick:handler,...extra},text);
    const keyboard=e=>{
      if(e.target!==e.currentTarget)return;
      const actions={ArrowLeft:()=>scene.current?.rotate(-Math.PI/12),ArrowRight:()=>scene.current?.rotate(Math.PI/12),
        '+':()=>scene.current?.zoom(1.3),'=':()=>scene.current?.zoom(1.3),'-':()=>scene.current?.zoom(1/1.3),
        Home:()=>scene.current?.reset(),Enter:()=>scene.current?.select(plot.id,true)};
      if(actions[e.key]){e.preventDefault();actions[e.key]();}
    };
    return h('section',{className:'map-card vm-card'+(expanded?' vm-expanded':''),'aria-label':'Объемный макет поселка'},
      h('header',{className:'vm-header'},h('h1',null,'Макет поселка'),toggle),
      h('div',{className:'vm-tools'},
        h('div',{className:'vm-period',role:'group','aria-label':'Время суток'},
          ...[['day','День'],['evening','Вечер'],['night','Ночь']].map(([key,title])=>
            button([icon(key),h('span',{key:'title'},title)],title,()=>setPeriod(key),{key,'aria-pressed':period===key}))),
        h('label',{className:'vm-visit'},icon('place'),h('select',{'aria-label':'Прогулка по поселку',disabled:loading,value:'',
          onChange:e=>scene.current?.visit(e.target.value)},
          ...[['','Прогулка'],['square','Площадь'],['canteen','Добрая столовая'],['market','Цветы'],['pond','Пруд и причал'],
            ['mill','Мельница'],['entry','Въезд']].map(([key,title])=>h('option',{key,value:key,disabled:!key},title)))),
        button(icon('labels'),'Номера участков',()=>setLabels(!showLabels),{'aria-pressed':showLabels}),
        button(icon(playing?'pause':'play'),playing?'Остановить анимацию':'Включить анимацию',()=>setPlaying(!playing),{className:playing?'':'vm-play'})),
      h('div',{className:'vm-stage',ref:host,tabIndex:0,role:'region','aria-label':'Вращаемая карта поселка',
        'aria-describedby':'vm-help',onKeyDown:keyboard},
        h('div',{className:'vm-numbers',hidden:!showLabels,ref:numbers,'aria-hidden':true},
          data.plots.map(p=>h('span',{key:p.id,'data-plot-number':p.id,
            onClick:()=>approach(p.id),className:'vm-number'+(p.id===plot.id?' vm-current':'')},p.id))),
        loading&&h('span',{className:'vm-loading',role:'status'},'Загрузка макета…'),
        h('div',{className:'vm-stage-actions'},
          button('↶','Повернуть влево',()=>scene.current?.rotate(-Math.PI/8)),
          button('↷','Повернуть вправо',()=>scene.current?.rotate(Math.PI/8)),
          button('−','Отдалить',()=>scene.current?.zoom(1/1.35)),
          button('+','Приблизить',()=>scene.current?.zoom(1.35)),
          button('Весь поселок','Показать весь поселок',()=>scene.current?.reset(),{className:'vm-fit'})),
        button(expanded?'Свернуть':'Развернуть',expanded?'Свернуть макет':'Развернуть макет',
          ()=>setExpanded(!expanded),{ref:expandButton,className:'vm-expand','aria-pressed':expanded})),
      h('div',{className:'vm-selection'},
        h('label',null,'Участок',h('select',{value:plot.id,onChange:e=>approach(Number(e.target.value))},data.plots.map(p=>{
          const owner=props.assignmentsByPlot.get(p.id);
          return h('option',{key:p.id,value:p.id},String(p.id).padStart(2,'0')+' · '+(owner?.student??'Свободен'));
        }))),
        h('span',{className:'vm-status','aria-live':'polite'},caption),
        h('button',{type:'button',className:'primary-action',onClick:()=>{
          setExpanded(false); props.onOpenAssignment();
        }},assigned?.cardId?'Открыть задание':'Открыть участок')),
      h('p',{id:'vm-help',className:'vm-help'},
        h('span',{className:'vm-touch-help'},expanded?'Поверните поселок одним пальцем, приблизьте двумя. ':'Разверните карту для вращения. '),
        'Нажмите на дом или номер участка, чтобы приблизиться. На '+received+' из '+props.assignmentsByPlot.size+' закрепленных участков уже есть модели домов. Пока модели нет, стройка показана условно.'+
        (plot.id===16 && assigned?' Двор участка 16 показан по схеме задания.':'')));
  };
}
