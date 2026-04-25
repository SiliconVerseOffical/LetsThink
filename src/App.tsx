import { useEffect } from 'react';
import { MindMap } from './components/MindMap';
import { useMindMapStore } from './store/mindMapStore';

function App() {
  const { initializeMap } = useMindMapStore();
  
  useEffect(() => {
    initializeMap('我的思维导图');
    
    const rootId = useMindMapStore.getState().data.rootNodeId;
    
    useMindMapStore.getState().addNode(rootId, '项目规划', 0);
    useMindMapStore.getState().addNode(rootId, '设计文档', 1);
    useMindMapStore.getState().addNode(rootId, '开发任务', 2);
    useMindMapStore.getState().addNode(rootId, '测试计划', 3);
    
    const nodes = useMindMapStore.getState().data.nodes;
    const projectNode = Object.values(nodes).find(n => n.content === '项目规划');
    if (projectNode) {
      useMindMapStore.getState().addNode(projectNode.id, '需求分析');
      useMindMapStore.getState().addNode(projectNode.id, '时间线');
      useMindMapStore.getState().addNode(projectNode.id, '资源分配');
    }
    
    const devNode = Object.values(nodes).find(n => n.content === '开发任务');
    if (devNode) {
      useMindMapStore.getState().addNode(devNode.id, '前端开发');
      useMindMapStore.getState().addNode(devNode.id, '后端开发');
      useMindMapStore.getState().addNode(devNode.id, 'API集成');
    }
  }, [initializeMap]);
  
  return (
    <div className="w-full h-full overflow-hidden">
      <MindMap />
    </div>
  );
}

export default App;
