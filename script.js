
/* =========================================
   SMART CITY TRAFFIC MANAGEMENT SYSTEM
   ========================================= */

/* CITY LOCATIONS */

const places = [
  {id:"A",name:"Central",x:105,y:80},
  {id:"B",name:"North",x:285,y:45},
  {id:"C",name:"East",x:500,y:105},
  {id:"D",name:"Market",x:190,y:195},
  {id:"E",name:"Hospital",x:405,y:205},
  {id:"F",name:"South",x:90,y:315},
  {id:"G",name:"Airport",x:300,y:330},
  {id:"H",name:"West",x:535,y:315}
];

const roads = [
  {a:"A",b:"B",distance:4,vehicles:42},
  {a:"A",b:"D",distance:3,vehicles:18},
  {a:"A",b:"F",distance:8,vehicles:65},
  {a:"B",b:"C",distance:5,vehicles:30},
  {a:"B",b:"D",distance:2,vehicles:12},
  {a:"C",b:"D",distance:6,vehicles:54},
  {a:"C",b:"E",distance:3,vehicles:25},
  {a:"C",b:"H",distance:7,vehicles:38},
  {a:"D",b:"E",distance:4,vehicles:47},
  {a:"D",b:"F",distance:5,vehicles:21},
  {a:"D",b:"G",distance:7,vehicles:33},
  {a:"E",b:"G",distance:3,vehicles:59},
  {a:"E",b:"H",distance:6,vehicles:16},
  {a:"F",b:"G",distance:4,vehicles:28},
  {a:"G",b:"H",distance:5,vehicles:51}
];

const placeById = Object.fromEntries(
  places.map(p=>[p.id,p])
);

function roadName(r) {
  return `${placeById[r.a].name} – ${placeById[r.b].name}`;
}

function getTrafficRecords() {
  return roads.map(r=>({
    road:roadName(r),
    vehicles:r.vehicles
  }));
}

/* =========================================
   GRAPH CREATION
   TRAFFIC-AWARE EDGE WEIGHTS
   ========================================= */

function buildGraph() {
  const graph={};

  places.forEach(p=>{
    graph[p.id]=[];
  });

  roads.forEach(r=>{
    const trafficCost =
      r.distance*(1+r.vehicles/100);

    graph[r.a].push({
      to:r.b,
      weight:trafficCost,
      distance:r.distance,
      vehicles:r.vehicles
    });

    graph[r.b].push({
      to:r.a,
      weight:trafficCost,
      distance:r.distance,
      vehicles:r.vehicles
    });
  });

  return graph;
}

/* =========================================
   TAB NAVIGATION
   ========================================= */

document.querySelectorAll(".tab").forEach(button=>{
  button.addEventListener("click",()=>{
    document.querySelectorAll(".tab").forEach(tab=>{
      tab.classList.toggle("active",tab===button);
    });

    document.querySelectorAll(".panel").forEach(panel=>{
      panel.classList.toggle(
        "active",
        panel.id===button.dataset.tab
      );
    });
  });
});

/* =========================================
   CITY MAP
   ========================================= */

function drawMap(svgId,current=null,visited=[],path=[]) {
  const svg=document.getElementById(svgId);
  let output="";

  roads.forEach((r,index)=>{
    const p=placeById[r.a];
    const q=placeById[r.b];

    const edge1=r.a+"-"+r.b;
    const edge2=r.b+"-"+r.a;

    const isPath=path.includes(edge1)||path.includes(edge2);
    const isVisited=visited.includes(r.a)&&visited.includes(r.b);

    let lineClass="";

    if(isPath) lineClass="active";
    else if(isVisited) lineClass="explored";

    output+=`
      <line class="road ${lineClass}"
        x1="${p.x}" y1="${p.y}"
        x2="${q.x}" y2="${q.y}"/>
    `;

    const dx=q.x-p.x;
    const dy=q.y-p.y;
    const length=Math.sqrt(dx*dx+dy*dy)||1;

    const mx=(p.x+q.x)/2;
    const my=(p.y+q.y)/2;

    // ROAD DISTANCE
    output+=`
      <rect x="${mx-14}" y="${my-10}"
        width="28" height="17" rx="5"
        fill="white" stroke="#dce4eb"/>

      <text x="${mx}" y="${my+2}"
        text-anchor="middle" font-size="9"
        fill="#526273">${r.distance}km</text>
    `;

    // TRAFFIC LABEL
    const side=index%2===0?1:-1;
    const offset=18*side;

    const tx=mx-(dy/length)*offset;
    const ty=my+(dx/length)*offset;

    output+=`
      <g>
        <rect x="${tx-25}" y="${ty-9}"
          width="50" height="18" rx="7"
          fill="white" stroke="#cfe3df"/>

        <text x="${tx-15}" y="${ty+3}" font-size="10">🚗</text>

        <text x="${tx+8}" y="${ty+3}"
          text-anchor="middle" font-size="8"
          font-weight="bold" fill="#087f78">
          ${r.vehicles}/m
        </text>
      </g>
    `;
  });

  places.forEach(p=>{
    let cls="";

    if(p.id===current) cls="current";
    else if(visited.includes(p.id)) cls="visited";

    output+=`
      <g class="node ${cls}">
        <circle cx="${p.x}" cy="${p.y}" r="17"/>
        <text x="${p.x}" y="${p.y}">${p.id}</text>
      </g>

      <text x="${p.x}" y="${p.y+31}"
        text-anchor="middle"
        font-size="9"
        fill="#8794a1">${p.name}</text>
    `;
  });

  svg.innerHTML=output;
}

/* =========================================
   DROPDOWNS
   ========================================= */

function fillDropdown(id) {
  document.getElementById(id).innerHTML=
    places.map(p=>`
      <option value="${p.id}">
        ${p.name} (${p.id})
      </option>
    `).join("");
}

["startNode","endNode","dfsStart"].forEach(fillDropdown);

document.getElementById("endNode").value="H";

drawMap("routeMap");
drawMap("dfsMap");

/* =========================================
   EDITABLE ROAD DATA
   ========================================= */

function renderRoadEditor() {
  document.getElementById("roadEditorRows").innerHTML=
    roads.map((r,i)=>`
      <tr>
        <td>${roadName(r)}</td>

        <td>
          <input type="number" min="1" max="999"
            id="distance${i}" value="${r.distance}">
        </td>

        <td>
          <input type="number" min="0" max="9999"
            id="traffic${i}" value="${r.vehicles}">
        </td>
      </tr>
    `).join("");
}

renderRoadEditor();

function applyRoadChanges() {
  const changes=[];

  for(let i=0;i<roads.length;i++) {
    const distance=Number(
      document.getElementById("distance"+i).value
    );

    const vehicles=Number(
      document.getElementById("traffic"+i).value
    );

    if(!Number.isInteger(distance)||distance<1||distance>999||
       !Number.isInteger(vehicles)||vehicles<0||vehicles>9999) {
      alert("Enter valid whole numbers for distance and cars per minute.");
      return;
    }

    changes.push({distance,vehicles});
  }

  changes.forEach((value,i)=>{
    roads[i].distance=value.distance;
    roads[i].vehicles=value.vehicles;
  });

  drawMap("routeMap");
  drawMap("dfsMap");

  document.getElementById("roadDataStatus").textContent=
    "Changes applied successfully. All simulations use updated road data.";

  document.getElementById("routeStatus").textContent=
    "Road values updated";

  document.getElementById("routeDistance").textContent="— km";
  document.getElementById("routeCost").textContent="—";
  document.getElementById("routeResult").textContent="Run Dijkstra again";

  routeFrames=[];
  routeIndex=0;

  document.getElementById("routeSteps").innerHTML=
    "<li>Road values changed. Run Dijkstra again.</li>";

  runMergeSort();
  runQuickSort();

  dfsFrames=[];
  dfsIndex=0;

  document.getElementById("dfsStatus").textContent="Road values updated";
  document.getElementById("dfsOrder").textContent="Run DFS again";
  document.getElementById("dfsSteps").innerHTML=
    "<li>Road values changed. Run DFS again.</li>";

  drawMap("dfsMap");
}

document.getElementById("applyRoadData")
  .addEventListener("click",applyRoadChanges);

/* =========================================
   DIJKSTRA WITH RELAXATION
   ========================================= */

let routeFrames=[];
let routeIndex=0;

function findShortestRoute() {
  const start=document.getElementById("startNode").value;
  const end=document.getElementById("endNode").value;

  const graph=buildGraph();

  const distance={};
  const previous={};
  const visited=new Set();
  const frames=[];

  places.forEach(p=>{
    distance[p.id]=Infinity;
  });

  distance[start]=0;

  frames.push({
    current:null,
    visited:[],
    distance:{...distance},
    path:[],
    message:
      `INITIALIZATION: Starting at ${placeById[start].name}. `+
      `Traffic-adjusted cost = 0. All other costs are infinity.`
  });

  while(visited.size<places.length) {
    let current=null;

    places.forEach(p=>{
      if(!visited.has(p.id) &&
        (current===null||distance[p.id]<distance[current])) {
        current=p.id;
      }
    });

    if(current===null||distance[current]===Infinity) {
      break;
    }

    visited.add(current);

    frames.push({
      current,
      visited:[...visited],
      distance:{...distance},
      message:
        `SELECT: ${placeById[current].name}. `+
        `It has the smallest unvisited traffic-adjusted cost: `+
        `${distance[current].toFixed(2)}.`
    });

    if(current===end) break;

    graph[current].forEach(edge=>{
      if(visited.has(edge.to)) return;

      const oldCost=distance[edge.to];
      const newCost=distance[current]+edge.weight;

      const calculation=
        `${distance[current].toFixed(2)} + `+
        `(${edge.distance} × (1 + ${edge.vehicles}/100)) = `+
        `${newCost.toFixed(2)}`;

      if(newCost<oldCost) {
        distance[edge.to]=newCost;
        previous[edge.to]=current;

        frames.push({
          current,
          visited:[...visited],
          distance:{...distance},
          message:
            `RELAXATION: Check ${current} → ${edge.to}. `+
            `Calculation: ${calculation}. `+
            `New cost is lower than the previous cost `+
            `${oldCost===Infinity?"infinity":oldCost.toFixed(2)}. `+
            `UPDATE the distance.`
        });

      } else {
        frames.push({
          current,
          visited:[...visited],
          distance:{...distance},
          message:
            `RELAXATION: Check ${current} → ${edge.to}. `+
            `Calculation: ${calculation}. `+
            `This is not better than the existing cost `+
            `${oldCost.toFixed(2)}. KEEP the existing value.`
        });
      }
    });
  }

  let path=[];
  let current=end;

  if(distance[end]!==Infinity) {
    while(current) {
      path.unshift(current);

      if(current===start) break;

      current=previous[current];
    }
  }

  let actualDistance=0;

  for(let i=1;i<path.length;i++) {
    const road=roads.find(r=>
      (r.a===path[i-1]&&r.b===path[i])||
      (r.b===path[i-1]&&r.a===path[i])
    );

    if(road) actualDistance+=road.distance;
  }

  const finalMessage=path.length
    ?`FINAL RESULT: Selected route is ${path.join(" → ")}. `+
     `Actual distance = ${actualDistance} km. `+
     `Traffic-adjusted cost = ${distance[end].toFixed(2)}.`
    :"No route found.";

  frames.push({
    current:end,
    visited:[...visited],
    distance:{...distance},
    path,
    message:finalMessage
  });

  routeFrames=frames;
  routeIndex=0;

  document.getElementById("routeDistance").textContent=
    path.length?actualDistance+" km":"No route";

  document.getElementById("routeCost").textContent=
    path.length?distance[end].toFixed(2):"No route";

  document.getElementById("routeResult").textContent=
    path.join(" → ")||"No route found";

  renderRouteStep();
}

function renderRouteStep() {
  if(!routeFrames.length) return;

  const f=routeFrames[routeIndex];
  const path=f.path||[];
  const edges=[];

  for(let i=1;i<path.length;i++) {
    edges.push(path[i-1]+"-"+path[i]);
  }

  drawMap("routeMap",f.current,f.visited,edges);

  document.getElementById("routeStatus").textContent=
    `Step ${routeIndex+1} of ${routeFrames.length}`;

  document.getElementById("routeStepCount").textContent=
    `${routeFrames.length} steps`;

  document.getElementById("routeSteps").innerHTML=
    routeFrames.map((frame,i)=>`
      <li class="${i===routeIndex?"current-step":""}">
        ${frame.message}
      </li>
    `).join("");
}

document.getElementById("findRoute").onclick=findShortestRoute;

document.getElementById("routePrev").onclick=()=>{
  if(routeIndex>0) {
    routeIndex--;
    renderRouteStep();
  }
};

document.getElementById("routeNext").onclick=()=>{
  if(routeIndex<routeFrames.length-1) {
    routeIndex++;
    renderRouteStep();
  }
};

/* =========================================
   DEPTH FIRST SEARCH
   ========================================= */

let dfsFrames=[];
let dfsIndex=0;

function startDFS() {
  const start=document.getElementById("dfsStart").value;
  const graph=buildGraph();

  const visited=new Set();
  const frames=[];

  function visit(current,parent=null) {
    visited.add(current);

    frames.push({
      current,
      visited:[...visited],
      message:
        `VISIT: ${placeById[current].name}. Mark this location as visited.`
    });

    graph[current].forEach(edge=>{
      if(!visited.has(edge.to)) {
        frames.push({
          current,
          visited:[...visited],
          message:
            `MOVE: Follow the road from ${current} to unvisited location ${edge.to}.`
        });

        visit(edge.to,current);

      } else if(edge.to!==parent) {
        frames.push({
          current,
          visited:[...visited],
          message:
            `${edge.to} is already visited. Do not visit it again.`
        });
      }
    });

    frames.push({
      current:parent,
      visited:[...visited],
      message:parent
        ?`BACKTRACK: No unvisited neighbours remain at ${current}. Return to ${parent}.`
        :"DFS exploration is complete."
    });
  }

  visit(start);

  dfsFrames=frames;
  dfsIndex=0;

  const order=[...new Set(
    frames
      .filter(f=>f.message.startsWith("VISIT"))
      .map(f=>f.current)
  )];

  document.getElementById("dfsOrder").textContent=
    order.join(" → ");

  renderDFSStep();
}

function renderDFSStep() {
  if(!dfsFrames.length) return;

  const f=dfsFrames[dfsIndex];

  drawMap("dfsMap",f.current,f.visited);

  document.getElementById("dfsStatus").textContent=
    `Step ${dfsIndex+1} of ${dfsFrames.length}`;

  document.getElementById("dfsStepCount").textContent=
    `${dfsFrames.length} steps`;

  document.getElementById("dfsSteps").innerHTML=
    dfsFrames.map((frame,i)=>`
      <li class="${i===dfsIndex?"current-step":""}">
        ${frame.message}
      </li>
    `).join("");
}

document.getElementById("runDfs").onclick=startDFS;

document.getElementById("dfsPrev").onclick=()=>{
  if(dfsIndex>0) {
    dfsIndex--;
    renderDFSStep();
  }
};

document.getElementById("dfsNext").onclick=()=>{
  if(dfsIndex<dfsFrames.length-1) {
    dfsIndex++;
    renderDFSStep();
  }
};

/* =========================================
   MERGE SORT
   SORT ROAD RECORDS BY TRAFFIC
   ========================================= */

let mergeFrames=[];
let mergeIndex=0;

function mergeSort(input) {
  const array=input.map(x=>({...x}));
  const frames=[];

  function divide(low,high) {
    if(high-low<=1) {
      return array.slice(low,high);
    }

    const middle=Math.floor((low+high)/2);

    frames.push({
      array:array.map(x=>({...x})),
      low,
      high,
      message:
        `DIVIDE: Split the current group of roads into two smaller groups.`
    });

    const left=divide(low,middle);
    const right=divide(middle,high);

    let i=0;
    let j=0;
    const merged=[];

    while(i<left.length&&j<right.length) {
      frames.push({
        array:array.map(x=>({...x})),
        low,
        high,
        message:
          `COMPARE: ${left[i].road} (${left[i].vehicles}) `+
          `with ${right[j].road} (${right[j].vehicles}).`
      });

      if(left[i].vehicles<=right[j].vehicles) {
        merged.push(left[i]);
        i++;
      } else {
        merged.push(right[j]);
        j++;
      }
    }

    while(i<left.length) merged.push(left[i++]);
    while(j<right.length) merged.push(right[j++]);

    for(let k=0;k<merged.length;k++) {
      array[low+k]=merged[k];
    }

    frames.push({
      array:array.map(x=>({...x})),
      low,
      high,
      message:
        `MERGE: Combine the two smaller groups in ascending order of cars per minute.`
    });

    return merged;
  }

  divide(0,array.length);

  frames.push({
    array:array.map(x=>({...x})),
    low:0,
    high:array.length,
    done:true,
    message:
      "COMPLETED: All roads are sorted from least traffic to most traffic."
  });

  return frames;
}

function renderRoadCards(array,classes={}) {
  return array.map((r,i)=>`
    <div class="road-cell ${classes[i]||""}">
      <b>${r.vehicles}</b>
      <small>cars/min</small>
      <span>${r.road}</span>
    </div>
  `).join("");
}

function runMergeSort() {
  mergeFrames=mergeSort(getTrafficRecords());
  mergeIndex=0;
  renderMergeStep();
}

function renderMergeStep() {
  if(!mergeFrames.length) return;

  const frame=mergeFrames[mergeIndex];
  const classes={};

  for(let i=frame.low;i<frame.high;i++) {
    classes[i]=frame.done?"done":"";
  }

  document.getElementById("mergeVisual").innerHTML=
    renderRoadCards(frame.array,classes);

  document.getElementById("mergeAction").textContent=
    frame.message;

  document.getElementById("mergeCounter").textContent=
    `Step ${mergeIndex+1} of ${mergeFrames.length}`;
}

document.getElementById("runMerge").onclick=runMergeSort;

document.getElementById("mergePrev").onclick=()=>{
  if(mergeIndex>0) {
    mergeIndex--;
    renderMergeStep();
  }
};

document.getElementById("mergeNext").onclick=()=>{
  if(mergeIndex<mergeFrames.length-1) {
    mergeIndex++;
    renderMergeStep();
  }
};

/* =========================================
   QUICK SORT
   SORT SAME ROAD RECORDS BY TRAFFIC
   ========================================= */

let quickFrames=[];
let quickIndex=0;

function quickSort(input) {
  const array=input.map(x=>({...x}));
  const frames=[];

  function partition(low,high) {
    const pivot=array[high];

    frames.push({
      array:array.map(x=>({...x})),
      pivot:high,
      compare:-1,
      swap:-1,
      message:
        `PIVOT: Select ${pivot.road}, which has ${pivot.vehicles} cars/min.`
    });

    let i=low;

    for(let j=low;j<high;j++) {
      frames.push({
        array:array.map(x=>({...x})),
        pivot:high,
        compare:j,
        swap:-1,
        message:
          `COMPARE: ${array[j].road} (${array[j].vehicles}) `+
          `with pivot ${pivot.road} (${pivot.vehicles}).`
      });

      if(array[j].vehicles<=pivot.vehicles) {
        if(i!==j) {
          [array[i],array[j]]=[array[j],array[i]];

          frames.push({
            array:array.map(x=>({...x})),
            pivot:high,
            compare:-1,
            swap:i,
            message:
              `SWAP: Move ${array[i].road} into the group of smaller or equal traffic values.`
          });
        }

        i++;
      }
    }

    [array[i],array[high]]=[array[high],array[i]];

    frames.push({
      array:array.map(x=>({...x})),
      pivot:i,
      compare:-1,
      swap:i,
      message:
        `PARTITION: Place the pivot in its correct position. `+
        `Smaller or equal values are on the left and larger values are on the right.`
    });

    return i;
  }

  function sort(low,high) {
    if(low<high) {
      const pivotIndex=partition(low,high);

      sort(low,pivotIndex-1);
      sort(pivotIndex+1,high);
    }
  }

  sort(0,array.length-1);

  frames.push({
    array:array.map(x=>({...x})),
    pivot:-1,
    compare:-1,
    swap:-1,
    done:true,
    message:
      "COMPLETED: All roads are sorted from least traffic to most traffic."
  });

  return frames;
}

function runQuickSort() {
  quickFrames=quickSort(getTrafficRecords());
  quickIndex=0;
  renderQuickStep();
}

function renderQuickStep() {
  if(!quickFrames.length) return;

  const frame=quickFrames[quickIndex];
  const classes={};

  if(frame.pivot>=0) classes[frame.pivot]="pivot";
  if(frame.compare>=0) classes[frame.compare]="compare";
  if(frame.swap>=0) classes[frame.swap]="swap";

  if(frame.done) {
    frame.array.forEach((x,i)=>{
      classes[i]="done";
    });
  }

  document.getElementById("quickVisual").innerHTML=
    renderRoadCards(frame.array,classes);

  document.getElementById("quickAction").textContent=
    frame.message;

  document.getElementById("quickCounter").textContent=
    `Step ${quickIndex+1} of ${quickFrames.length}`;
}

document.getElementById("runQuick").onclick=runQuickSort;

document.getElementById("quickPrev").onclick=()=>{
  if(quickIndex>0) {
    quickIndex--;
    renderQuickStep();
  }
};

document.getElementById("quickNext").onclick=()=>{
  if(quickIndex<quickFrames.length-1) {
    quickIndex++;
    renderQuickStep();
  }
};

/* =========================================
   INITIAL SORTING DEMONSTRATIONS
   ========================================= */

runMergeSort();
runQuickSort();
