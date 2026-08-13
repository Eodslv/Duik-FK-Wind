/*
    Duik_FK_Wind_ALL_IN_ONE.jsx

    No prerequisite and no existing Wind_CTRL required.
    Select Duik Hair controller layers containing FK Overlap and run once.

    Creates/reuses Wind_CTRL, creates the FK Overlap master, preserves each
    layer's original characteristics, adds deterministic variation, and adds
    perfectly loopable wind motion to Curve.
*/
(function () {
    var LOG=[];
    function log(s){LOG.push(String(s));}
    function pad(n){return n<10?"0"+n:String(n);}
    function stamp(){var d=new Date();return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+"_"+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());}
    function saveLog(){
        var root=Folder.desktop;
        try{if(app.project.file)root=app.project.file.parent;}catch(e1){}
        try{
            var dir=new Folder(root.fsName+"/Duik_FK_Wind_Logs");if(!dir.exists)dir.create();
            var f=new File(dir.fsName+"/Duik_FK_Wind_ALL_"+stamp()+".txt");f.encoding="UTF-8";f.lineFeed="Windows";
            if(f.open("w")){f.write(LOG.join("\r\n"));f.close();return f.fsName;}
        }catch(e2){}
        return "로그 저장 실패";
    }
    function norm(s){return String(s).toLowerCase().replace(/[\s_\-+\/]/g,"");}
    function esc(s){return String(s).replace(/"/g,'\\"');}
    function nameExists(comp,name){for(var i=1;i<=comp.numLayers;i++)if(comp.layer(i).name===name)return true;return false;}
    function uniqueName(comp,base){if(!nameExists(comp,base))return base;var n=1;while(nameExists(comp,base+" "+n))n++;return base+" "+n;}
    function findFK(layer){
        var fx=layer.property("ADBE Effect Parade");if(!fx)return null;
        for(var i=1;i<=fx.numProperties;i++){var e=fx.property(i);if(norm(e.name+" "+(e.matchName||"")).indexOf("fkoverlap")!==-1)return e;}
        return null;
    }
    function findWind(comp){for(var i=1;i<=comp.numLayers;i++){var l=comp.layer(i);if(norm(l.name).indexOf("windctrl")===0&&findFK(l))return l;}return null;}
    function namedEffect(layer,name){var fx=layer.property("ADBE Effect Parade");for(var i=1;i<=fx.numProperties;i++)if(fx.property(i).name===name)return fx.property(i);return null;}
    function ensureControl(layer,name,matchName,value){
        var e=namedEffect(layer,name);
        if(!e){e=layer.property("ADBE Effect Parade").addProperty(matchName);e.name=name;log("CONTROL CREATE | "+name);}else log("CONTROL REUSE | "+name);
        e.property(1).setValue(value);
    }
    function raw(p){var enabled=false,v;try{enabled=p.expressionEnabled;if(enabled)p.expressionEnabled=false;v=p.value;}finally{try{if(enabled)p.expressionEnabled=true;}catch(e){}}return v;}
    function lit(v){return "("+String(v)+")";}
    function hash(s){var h=0;for(var i=0;i<s.length;i++)h=((h<<5)-h+s.charCodeAt(i))&0x7fffffff;return h%1000000;}
    function masterRef(wind,master,index){return 'thisComp.layer("'+esc(wind.name)+'").effect("'+esc(master.name)+'")('+index+')';}
    function copyCore(template,master){
        var indices=[5,6,7,8,9,11,12];
        for(var i=0;i<indices.length;i++){
            var index=indices[i];
            try{master.property(index).setValue(template.property(index).value);log("MASTER COPY OK | index="+index+" | "+template.property(index).name);}catch(e){log("MASTER COPY FAIL | index="+index+" | "+e.toString());}
        }
    }
    function createWind(comp,template){
        var layer=comp.layers.addNull();layer.name=uniqueName(comp,"Wind_CTRL");layer.label=10;log("WIND CREATE | "+layer.name);
        var master=null,fx=layer.property("ADBE Effect Parade");
        try{master=fx.addProperty(template.matchName);}catch(e1){log("ADD MATCHNAME FAIL | "+e1.toString());try{master=fx.addProperty(template.name);}catch(e2){log("ADD NAME FAIL | "+e2.toString());}}
        if(!master){try{layer.remove();}catch(e3){}return null;}
        master.name="FK Overlap - WIND MASTER";copyCore(template,master);return layer;
    }
    function clampLines(p){
        var s="";
        try{if(p.hasMin)s+='result=Math.max('+lit(p.minValue)+',result);\n';}catch(e1){}
        try{if(p.hasMax)s+='result=Math.min('+lit(p.maxValue)+',result);\n';}catch(e2){}
        return s;
    }
    function staticExpression(wind,master,layer,p,index,localBase,masterBase,randomControl,type){
        var x='var w=thisComp.layer("'+esc(wind.name)+'");\n'+
              'var masterValue='+masterRef(wind,master,index)+';\n'+
              'var result='+lit(localBase)+'+(masterValue-'+lit(masterBase)+');\n';
        if(randomControl){
            x+='var range=Math.abs(w.effect("'+randomControl+'")(1));\n'+
               'var seed=Math.floor(w.effect("Wind Seed")(1));\n'+
               'seedRandom(seed+'+hash(layer.name+"|"+type+"|"+index)+',true);\n'+
               'result+=random(-range,range);\n';
        }
        return x+clampLines(p)+'result;';
    }
    function curveExpression(wind,master,layer,p,index,localBase,masterBase){
        var h=hash(layer.name+"|curve-motion|"+index);
        var x='var w=thisComp.layer("'+esc(wind.name)+'");\n'+
              'var masterValue='+masterRef(wind,master,index)+';\n'+
              'var on=w.effect("Wind On")(1);\n'+
              'var direction=w.effect("Wind Direction")(1);\n'+
              'var strength=Math.abs(w.effect("Wind Strength")(1));\n'+
              'var cycles=Math.max(1,Math.round(w.effect("Wind Speed (cycles/loop)")(1)));\n'+
              'var loopSec=Math.max(thisComp.frameDuration,w.effect("Wind Loop Duration (sec)")(1));\n'+
              'var turbulence=Math.max(0,Math.min(100,w.effect("Wind Turbulence (%)")(1)))/100;\n'+
              'var seed=Math.floor(w.effect("Wind Seed")(1));\n'+
              'var curveRange=Math.abs(w.effect("Curve Random +/-")(1));\n'+
              'seedRandom(seed+'+h+',true);\n'+
              'var staticOffset=random(-curveRange,curveRange);\n'+
              'var phase1=random(0,Math.PI*2);\n'+
              'var phase2=random(0,Math.PI*2);\n'+
              'var phase3=random(0,Math.PI*2);\n'+
              'var layerGain=random(0.85,1.15);\n'+
              'var loopTime=((time%loopSec)+loopSec)%loopSec;\n'+
              'var t=loopTime/loopSec*Math.PI*2;\n'+
              'var wave1=Math.sin(t*cycles+phase1);\n'+
              'var wave2=Math.sin(t*cycles*2+phase2);\n'+
              'var wave3=Math.sin(t*cycles*3+phase3);\n'+
              'var wave=(wave1+turbulence*0.45*wave2+turbulence*0.25*wave3)/(1+turbulence*0.7);\n'+
              'var result='+lit(localBase)+'+(masterValue-'+lit(masterBase)+')+staticOffset;\n'+
              'result+=on*(direction+strength*layerGain*wave);\n';
        return x+clampLines(p)+'result;';
    }
    function applyLayer(layer,wind,master,report){
        var target=findFK(layer);if(!target){report.missing++;log("NO FK | "+layer.name);return;}
        var indices=[5,6,7,8,9,11,12];
        for(var i=0;i<indices.length;i++){
            var index=indices[i],p=null,masterP=null;
            try{p=target.property(index);masterP=master.property(index);}catch(e0){report.errors++;log("PROPERTY GET FAIL | "+layer.name+" | index="+index+" | "+e0.toString());continue;}
            if(!p||!masterP){report.errors++;log("PROPERTY MISSING | "+layer.name+" | index="+index);continue;}
            try{
                var localBase=raw(p),masterBase=raw(masterP),expression;
                if(index===5)expression=staticExpression(wind,master,layer,p,index,localBase,masterBase,"Flexibility Random +/-","flex");
                else if(index===6)expression=staticExpression(wind,master,layer,p,index,localBase,masterBase,"Resistance Random +/-","resist");
                else if(index===8)expression=curveExpression(wind,master,layer,p,index,localBase,masterBase);
                else expression=staticExpression(wind,master,layer,p,index,localBase,masterBase,null,"local");
                p.expression=expression;
                if(p.expressionError&&p.expressionError!==""){report.errors++;log("EXPRESSION ERROR | "+layer.name+" | index="+index+" | "+p.name+" | "+p.expressionError);}
                else{report.linked++;if(index===5)report.flex++;if(index===6)report.resist++;if(index===8)report.curve++;log("LINK OK | "+layer.name+" | index="+index+" | "+p.name+" | local="+localBase+" | master="+masterBase);}
            }catch(e){report.errors++;log("LINK EXCEPTION | "+layer.name+" | index="+index+" | "+e.toString());}
        }
    }
    function run(){
        log("Duik FK Wind ALL IN ONE");log("Date: "+new Date().toString());
        var comp=app.project.activeItem;
        if(!(comp instanceof CompItem)){var p0=saveLog();alert("활성 컴포지션을 열어 주세요.\n로그: "+p0);return;}
        var selected=comp.selectedLayers,valid=[],template=null;
        if(!selected||selected.length<1){var p1=saveLog();alert("FK Overlap이 있는 Hair 컨트롤러를 선택해 주세요.\n로그: "+p1);return;}
        for(var i=0;i<selected.length;i++){var f=findFK(selected[i]);log("SELECTED | "+selected[i].name+" | FK="+(f?"YES":"NO"));if(f){valid.push(selected[i]);if(!template)template=f;}}
        if(!template){var p2=saveLog();alert("선택 레이어에서 FK Overlap을 찾지 못했습니다.\n로그: "+p2);return;}

        var d=new Window("dialog","Duik FK Wind - All In One");d.alignChildren="fill";
        var physics=d.add("panel",undefined,"레이어별 물성 편차");physics.alignChildren="left";
        var motion=d.add("panel",undefined,"실제 바람 모션");motion.alignChildren="left";
        function field(panel,label,value){var g=panel.add("group");g.add("statictext",undefined,label);var e=g.add("edittext",undefined,String(value));e.characters=8;return e;}
        var seed=field(physics,"Seed",1000),flex=field(physics,"Flexibility +/-",8),resist=field(physics,"Resistance +/-",8),curve=field(physics,"Curve +/-",8);
        var direction=field(motion,"Direction (deg)",10),strength=field(motion,"Strength (deg)",12),speed=field(motion,"Speed (cycles/loop)",2),duration=field(motion,"Loop Duration (sec)",4),turbulence=field(motion,"Turbulence (%)",35);
        var buttons=d.add("group");buttons.alignment="right";buttons.add("button",undefined,"취소",{name:"cancel"});buttons.add("button",undefined,"적용",{name:"ok"});
        if(d.show()!==1){log("CANCEL");saveLog();return;}
        var v=[parseFloat(seed.text),parseFloat(flex.text),parseFloat(resist.text),parseFloat(curve.text),parseFloat(direction.text),parseFloat(strength.text),parseFloat(speed.text),parseFloat(duration.text),parseFloat(turbulence.text)];
        for(var n=0;n<v.length;n++)if(isNaN(v[n])){var p3=saveLog();alert("모든 값은 숫자로 입력해 주세요.\n로그: "+p3);return;}
        log("INPUT | "+v.join(" | "));

        var wind=null,master=null,created=false,failure="";
        var report={linked:0,flex:0,resist:0,curve:0,errors:0,missing:0};
        app.beginUndoGroup("Duik FK Wind ALL IN ONE");
        try{
            wind=findWind(comp);
            if(wind)log("WIND REUSE | "+wind.name);else{wind=createWind(comp,template);if(!wind)failure="Wind_CTRL에 FK Overlap 마스터 생성 실패: "+template.matchName;else created=true;}
            if(!failure){
                ensureControl(wind,"Wind Seed","ADBE Slider Control",Math.floor(v[0]));
                ensureControl(wind,"Flexibility Random +/-","ADBE Slider Control",Math.abs(v[1]));
                ensureControl(wind,"Resistance Random +/-","ADBE Slider Control",Math.abs(v[2]));
                ensureControl(wind,"Curve Random +/-","ADBE Slider Control",Math.abs(v[3]));
                ensureControl(wind,"Wind On","ADBE Checkbox Control",1);
                ensureControl(wind,"Wind Direction","ADBE Angle Control",v[4]);
                ensureControl(wind,"Wind Strength","ADBE Slider Control",Math.abs(v[5]));
                ensureControl(wind,"Wind Speed (cycles/loop)","ADBE Slider Control",Math.max(1,Math.round(v[6])));
                ensureControl(wind,"Wind Loop Duration (sec)","ADBE Slider Control",Math.max(comp.frameDuration,v[7]));
                ensureControl(wind,"Wind Turbulence (%)","ADBE Slider Control",Math.max(0,Math.min(100,v[8])));

                /* Effect additions invalidate property references. Always reacquire. */
                master=findFK(wind);
                if(!master)failure="컨트롤 생성 후 Wind FK Overlap 마스터 재탐색 실패";
                else for(var j=0;j<valid.length;j++)applyLayer(valid[j],wind,master,report);
            }
        }catch(e){failure=e.toString();log("UNHANDLED | "+failure+" | line="+(e.line||"?"));}
        finally{app.endUndoGroup();}
        log("SUMMARY | created="+created+" | linked="+report.linked+" | flex="+report.flex+" | resist="+report.resist+" | curve="+report.curve+" | errors="+report.errors+" | missing="+report.missing+(failure?" | failure="+failure:""));
        var path=saveLog();
        if(failure){alert("실패\n\n"+failure+"\n\n로그:\n"+path);return;}
        alert("완료\n\nWind_CTRL: "+(created?"자동 생성":"기존 사용")+"\n정상 링크: "+report.linked+"개\n실제 Curve 바람: "+report.curve+"개\n표현식 오류: "+report.errors+"개\n\n이제 Wind_CTRL의 방향·강도·속도·루프·난류로 바로 조절할 수 있습니다.\n\n로그:\n"+path);
    }
    run();
}());

