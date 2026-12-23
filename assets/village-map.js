import {modelStatus} from './model-status.js?v=plots18-39';
import {modelAnchors} from './revit-models.js?v=plots18-39';

// React и данные дает основная карта: обе версии открывают одну и ту же карточку.
export function createVillageMap(React, Plan, data) {
  const h=React.createElement;
  return function VillageMap(props){
    const [mode,setMode]=React.useState('3d');
    const [unavailable,setUnavailable]=React.useState(false);
    const [expanded,setExpanded]=React.useState(false);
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
      import('./village-scene.js?v=detailview1').then(async ({loadHouses,loadYards,mountVillage})=>{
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
    const status=assigned && modelStatus.get(plot.id);
    const caption=status==='accepted'?'Работа принята':status==='received'?
      (modelAnchors.has(plot.id)?'Модель получена':'Модель получена, 3D готовится'):
      assigned?'В журнале пока нет модели':'Участок свободен';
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
      h('div',{className:'vm-stage',ref:host,tabIndex:0,role:'region','aria-label':'Вращаемая карта поселка',
        'aria-describedby':'vm-help',onKeyDown:keyboard},
        h('div',{className:'vm-numbers',ref:numbers,'aria-hidden':true},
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
        'Нажмите на дом или номер участка, чтобы приблизиться. На '+received+' из '+props.assignmentsByPlot.size+' закрепленных участков уже есть модели домов.'+
        (plot.id===16 && assigned?' Двор участка 16 показан по схеме задания.':'')));
  };
}
