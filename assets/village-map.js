import {modelStatus,siteState,stageLabels} from './model-status.js?v=ars22';
import {modelAnchors} from './revit-models.js?v=stef26b';

export function plotStage(React,id) {
  const state=siteState(id,true);
  const title=state==='accepted'?'Хозяева заселились':stageLabels[state];
  return React.createElement('div',{className:'plot-stage','data-state':state},
    React.createElement('span',{className:'plot-stage-number'},String(id).padStart(2,'0')),
    React.createElement('span',null,title));
}

export function createVillageMap(React,data) {
  const h=React.createElement;
  const glyphs={
    rotate:'M12 2 6 5.2v6.6l6 3.2 6-3.2V5.2L12 2Zm-6 3.2 6 3.2 6-3.2M12 8.4V15',
    fit:'M3 8V4a1 1 0 0 1 1-1h4m8 0h4a1 1 0 0 1 1 1v4m0 8v4a1 1 0 0 1-1 1h-4M8 21H4a1 1 0 0 1-1-1v-4M7.5 11.5 12 7.6l4.5 3.9v5h-9Z',
    expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    collapse:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5'
  };
  function icon(name){
    const rotate=name==='left'||name==='right',zoom=name==='in'||name==='out';
    return h('svg',{viewBox:'0 0 24 24',width:22,height:22,fill:'none',stroke:'currentColor',
      strokeWidth:1.85,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,focusable:false},
      rotate? h('g',null,
        h('path',{d:glyphs.rotate,strokeWidth:1.65}),
        h('path',{d:'M20.5 12.6c1.05.76 1.5 1.48 1.5 2.24C22 17.4 17.7 19 12 19H2.45M6.45 15l-4 4 4 4',
          transform:name==='right'?'translate(24 0) scale(-1 1)':undefined})):
      zoom? h('g',null,h('circle',{cx:10.4,cy:10.4,r:7.25}),
        h('path',{d:'M15.65 15.65 21 21M7.4 10.4h6'+(name==='in'?'M10.4 7.4v6':'')})):
      h('path',{d:glyphs[name]}));
  }
  return function VillageMap(props){
    const [unavailable,setUnavailable]=React.useState(false);
    const [expanded,setExpanded]=React.useState(false);
    const [loading,setLoading]=React.useState(true);
    const host=React.useRef(null), numbers=React.useRef(null), scene=React.useRef(null);
    const latest=React.useRef(props), expandButton=React.useRef(null);
    latest.current=props;
    const occupied=[...props.assignmentsByPlot.keys()].sort((a,b)=>a-b).join(',');
    React.useEffect(()=>{
      if(unavailable)return;
      let active=true;
      const request=new AbortController();
      setLoading(true);
      function fallback(){
        if(!active)return;
        setUnavailable(true);setExpanded(false);
      }
      import('./village-scene.js?v=stef26b').then(async ({loadHouses,loadYards,mountVillage})=>{
        if(!active)return;
        const assignments=latest.current.assignmentsByPlot;
        const [houses,gardens]=await Promise.all([loadHouses(assignments,request.signal),loadYards(assignments,request.signal)]);
        if(!active)return;
        scene.current=mountVillage(host.current,numbers.current,data,houses,assignments,gardens,
          id=>latest.current.onSelect(id),fallback);
        scene.current.select(latest.current.selectedId);setLoading(false);
      }).catch(fallback);
      return ()=>{active=false;request.abort();scene.current?.destroy();scene.current=null;};
    },[unavailable,occupied]);
    React.useEffect(()=>{scene.current?.select(props.selectedId);},[props.selectedId]);
    React.useEffect(()=>{
      if(!expanded)return;
      const prev=document.body.style.overflow;
      document.body.style.overflow='hidden';
      const onKey=e=>{if(e.key==='Escape'){setExpanded(false);expandButton.current?.focus();}};
      window.addEventListener('keydown',onKey);
      return ()=>{window.removeEventListener('keydown',onKey);document.body.style.overflow=prev;};
    },[expanded]);
    const plot=data.plots.find(p=>p.id===props.selectedId);
    const assigned=props.assignmentsByPlot.get(plot.id);
    const status=siteState(plot.id,Boolean(assigned));
    const caption=stageLabels[status]+(modelStatus.has(plot.id)&&!modelAnchors.has(plot.id)?', 3D готовится':'');
    const received=[...props.assignmentsByPlot.keys()].filter(id=>modelStatus.has(id)&&modelAnchors.has(id)).length;
    function approach(id){props.onSelect(id);scene.current?.select(id,true);}
    const button=(name,label,handler,caption,extra={})=>h('button',
      {type:'button',title:label,'aria-label':label,onClick:handler,...extra},icon(name),caption);
    const keyboard=e=>{
      if(e.target!==e.currentTarget)return;
      const actions={ArrowLeft:()=>scene.current?.rotate(-Math.PI/12),ArrowRight:()=>scene.current?.rotate(Math.PI/12),
        '+':()=>scene.current?.zoom(1.3),'=':()=>scene.current?.zoom(1.3),'-':()=>scene.current?.zoom(1/1.3),
        Home:()=>scene.current?.reset(),Enter:()=>scene.current?.select(plot.id,true)};
      if(actions[e.key]){e.preventDefault();actions[e.key]();}
    };
    return h('section',{className:'map-card vm-card'+(expanded?' vm-expanded':'')},
      unavailable?h('div',{className:'vm-error',role:'alert'},'Не удалось открыть 3D-макет. ',
        h('button',{type:'button',onClick:()=>{setLoading(true);setUnavailable(false);}},'Повторить')):
      h('div',{className:'vm-stage',ref:host,tabIndex:0,role:'region','aria-label':'Вращаемая карта поселка',
        'aria-describedby':'vm-help',onKeyDown:keyboard},
        h('div',{className:'vm-numbers',hidden:loading,ref:numbers,'aria-hidden':true},
          data.plots.map(p=>h('span',{key:p.id,'data-plot-number':p.id,
            'data-state':siteState(p.id,props.assignmentsByPlot.has(p.id)),
            onClick:()=>approach(p.id),className:'vm-number'+(p.id===plot.id?' vm-current':'')},p.id))),
        loading&&h('span',{className:'vm-loading',role:'status'},'Загрузка макета…'),
        h('div',{className:'vm-stage-actions',role:'group','aria-label':'Управление камерой'},
          h('div',{className:'vm-pair'},
            button('left','Повернуть влево',()=>scene.current?.rotate(-Math.PI/8)),
            button('right','Повернуть вправо',()=>scene.current?.rotate(Math.PI/8))),
          h('div',{className:'vm-pair'},
            button('out','Отдалить',()=>scene.current?.zoom(1/1.35)),
            button('in','Приблизить',()=>scene.current?.zoom(1.35))),
          button('fit','Показать весь поселок',()=>scene.current?.reset(),'Весь поселок',{className:'vm-fit'})),
        button(expanded?'collapse':'expand',expanded?'Свернуть макет':'Развернуть макет',
          ()=>setExpanded(!expanded),expanded?'Свернуть':'Развернуть',
          {ref:expandButton,className:'vm-expand','aria-pressed':expanded})),
      h('div',{className:'vm-selection'},
        h('label',null,'Участок',h('select',{value:plot.id,onChange:e=>approach(Number(e.target.value))},data.plots.map(p=>{
          const owner=props.assignmentsByPlot.get(p.id);
          return h('option',{key:p.id,value:p.id},String(p.id).padStart(2,'0')+' · '+(owner?.student??'Свободен'));
        }))),
        h('span',{className:'vm-status','aria-live':'polite'},caption),
        h('button',{type:'button',className:'primary-action',onClick:()=>{
          setExpanded(false); props.onOpenAssignment();
        }},assigned?.cardId?'Открыть задание':'Открыть участок')),
      !unavailable&&h('p',{id:'vm-help',className:'vm-help'},
        h('span',{className:'vm-touch-help'},expanded?'Поверните поселок одним пальцем, приблизьте двумя. ':'Разверните карту для вращения. '),
        'Нажмите на дом или номер участка, чтобы приблизиться. На '+received+' из '+props.assignmentsByPlot.size+' закрепленных участков уже есть модели домов. Пока модели нет, стройка показана условно.'+
        (plot.id===16 && assigned?' Двор участка 16 показан по схеме задания.':'')));
  };
}
