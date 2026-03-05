import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import '../App.css';
import {resetProgress} from "../utils/api";

const NetworkGraph = ({ data, level, onNodeClick, title, l1GName, l2GName,onResetSuccess }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [highlightedNodes, setHighlightedNodes] = useState(new Set());
  const simulationRef = useRef(null);
  const [isStabilized, setIsStabilized] = useState(false);

  useEffect(() => {
  const handleResize = () => {
    if (svgRef.current) {
      const container = containerRef.current;
      if (container) {
        svgRef.current.style.height = `${container.clientHeight}px`;
      }
    }
  };

  window.addEventListener('resize', handleResize);
  handleResize(); // 初始调用

  return () => window.removeEventListener('resize', handleResize);
}, []);

  useEffect(() => {
    if (!data || !svgRef.current) return;

    // 自动点亮掌握度为100%的节点
    const newHighlightedNodes = new Set(highlightedNodes);
    data.nodes.forEach(node => {
      if (node.mastery === 1 && !highlightedNodes.has(node.id)) {
        newHighlightedNodes.add(node.id);
      }
    });
    if (newHighlightedNodes.size !== highlightedNodes.size) {
      setHighlightedNodes(newHighlightedNodes);
    }

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();
    setIsStabilized(false);

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    // 创建分组容器
    const zoomableGroup = svg.append("g");
    const linkGroup = zoomableGroup.append("g").attr("class", "links");
    const nodeGroup = zoomableGroup.append("g").attr("class", "nodes");

    // 颜色比例尺
    const color = d3.scaleOrdinal(d3.schemeCategory10);

    // 节点样式函数
    // 节点填充色 - 基于掌握度
    const masteryColor = d => {
      if (highlightedNodes.has(d.id)) return "#57d359";
      const mastery = d.mastery || 0;
      return mastery >= 0.8 ? "#80eea3" :
             mastery >= 0.6 ? "#ffde0c" :
             mastery >= 0.3 ? "#ffba0c" : "#ff9144";
    };

    // 节点边框色
    const borderColor = d => {
      // const mastery = d.mastery || 0;
      // if (highlightedNodes.has(d.id)) return "#fff859";
      // if (mastery === 1) return "#fff859";
      // if (mastery > 0.8) return "#4cda50";
      // if (mastery > 0.6) return "#4cda50";
      // if (mastery > 0.3) return "#FF9800";
      // // return "#F44336";
      // return "#ffffff";
    };

    const borderWidth = d => {
      // const mastery = d.mastery || 0;
      // if (highlightedNodes.has(d.id) || mastery === 1) return 3;
      return 2;
    };

    // 查找相关路径的函数
    const findRelatedPath = (startNode, nodes, links) => {
      const pathNodes = new Set([startNode.id]);
      const pathLinks = new Set();

      // 向前追踪（先修课程）
      const findPrerequisites = (nodeId) => {
        links.forEach(link => {
          if (link.target.id === nodeId && !pathNodes.has(link.source.id)) {
            pathNodes.add(link.source.id);
            pathLinks.add(link);
            findPrerequisites(link.source.id);
          }
        });
      };

      // 向后追踪（后续课程）
      const findSuccessors = (nodeId) => {
        links.forEach(link => {
          if (link.source.id === nodeId && !pathNodes.has(link.target.id)) {
            pathNodes.add(link.target.id);
            pathLinks.add(link);
            findSuccessors(link.target.id);
          }
        });
      };

      findPrerequisites(startNode.id);
      findSuccessors(startNode.id);

      return { pathNodes, pathLinks };
    };

    // 创建力导向图模拟 - 优化布局减少连线交错
    const simulation = d3.forceSimulation(data.nodes)
      .force("link", d3.forceLink(data.links)
        .id(d => d.id)
        .distance(d => 100 + (d.value || 1) * 20) // 增加基础距离
        .strength(0.5)) // 增加连线强度
      .force("charge", d3.forceManyBody()
        .strength(-800) // 增强排斥力，让节点更分散
        .distanceMin(50) // 设置最小距离
        .distanceMax(400)) // 设置最大距离
      .force("collision", d3.forceCollide()
        .radius(d => 30 + (d.mastery || 0) * 20) // 增加碰撞半径
        .strength(0.8)) // 增强碰撞强度
      .force("x", d3.forceX(width / 2).strength(0.05)) // 大幅减弱X轴中心力
      .force("y", d3.forceY(height / 2).strength(0.05)); // 大幅减弱Y轴中心力

    simulationRef.current = simulation;

    // 创建箭头 - 美化样式
    const defs = svg.append("defs");

    // 主要箭头样式 - 使用更优雅的箭头形状
    defs.append("marker")
      .attr("id", "arrow")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 28) // 箭头位置调整
      .attr("refY", 0)
      .attr("markerWidth", 7) // 增大箭头尺寸
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-4L10,0L0,4L2,0Z") // 鱼尾箭头
      .attr("fill", "#4a6572") // 更柔和的颜色
      .attr("stroke", "#344955")
      .attr("opacity", 0.8) // 整体透明度
      .attr("stroke-width", 0.5);

    // 可选：为高亮连接创建另一种箭头样式
    defs.append("marker")
      .attr("id", "arrow-highlight")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 30)
      .attr("refY", 0)
      .attr("markerWidth", 6)
      .attr("markerHeight", 5)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-4L10,0L0,4L2,0Z")
      .attr("fill", "#ff6b6b") // 高亮颜色
      .attr("stroke", "#c44545")
      .attr("stroke-width", 0.5);

    const gradient = defs.append("linearGradient")
      .attr("id", "rainbow-gradient")
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "100%")
      .attr("y2", "100%");

    // gradient.append("stop")
    //   .attr("offset", "0%")
    //   .attr("stop-color", "#ff6b6b");  // 红色
    //
    // gradient.append("stop")
    //   .attr("offset", "16.67%")
    //   .attr("stop-color", "#ffa726");  // 橙色
    //
    // gradient.append("stop")
    //   .attr("offset", "33.33%")
    //   .attr("stop-color", "#ffee58");  // 黄色
    //
    // gradient.append("stop")
    //   .attr("offset", "50%")
    //   .attr("stop-color", "#81ecec");  // 青色
    //
    // gradient.append("stop")
    //   .attr("offset", "66.67%")
    //   .attr("stop-color", "#74b9ff");  // 蓝色
    //
    // gradient.append("stop")
    //   .attr("offset", "83.33%")
    //   .attr("stop-color", "#a29bfe");  // 紫色

      gradient.append("stop")
      .attr("offset", "66.67%")
      .attr("stop-color", "#5aaafc");  // 蓝色

    // 创建连线
    const link = linkGroup.selectAll("line")
      .data(data.links)
      .enter().append("line")
      // 连线样式美化：
      .attr("stroke", d => {
        // 可以根据连接权重或其他属性设置不同颜色
        const value = d.value || 1;
        if (value > 2) return "#5d8aa8"; // 重要连接用不同颜色
        return "#7d93a0"; // 柔和的蓝色系
      })
      .attr("stroke-width", d => 1.5 + Math.sqrt(d.value || 1) * 0.8) // 更精细的宽度控制
      .attr("stroke-opacity", 0.7)
      .attr("stroke-linecap", "round") // 圆角端点
      .attr("marker-end", d => {
        const value = d.value || 1;
        // 根据连接权重使用不同的箭头样式
        return value > 2 ? "url(#arrow-fancy)" : "url(#arrow)";
      });

    // 创建节点组
    const node = nodeGroup.selectAll("g")
      .data(data.nodes)
      .enter().append("g")
      .attr("class", "node")
      .call(d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended))
      .on("click", (event, d) => onNodeClick(d))
      .on("contextmenu", async (event, d) => {
        event.preventDefault();
        if(d.mastery >= 0){
          try {
            // 立即更新本地UI状态为"加载中"
            const nodeElement = d3.select(event.currentTarget);
            nodeElement.classed("resetting", true);

          // 调用清零接口
          const resetResponse = await resetProgress(level === 1 ? l1GName : l2GName, d.id, 0);

          if (!resetResponse.data.success) {
            throw new Error(resetResponse.data.msg || "清零请求失败");
          }

            // 重新渲染当前节点
            highlightedNodes.delete(d.id)
            nodeElement.select("circle")
              .attr("fill", masteryColor(d))
              .attr("stroke", borderColor(d))
              .attr("stroke-width", borderWidth(d))
              .attr("r", 15); // 重置为最小半径

            nodeElement.selectAll("text")
              .filter((d, i, nodes) => nodes[i].textContent.includes("%"))
              .text("0%");


          // 成功后通知父组件重新加载数据
          if (onResetSuccess) {
            await onResetSuccess({
              level,
              nodeId: d.id
            });
          }

        } catch (error) {
          console.error('重置熟练度失败:', error);
          alert('重置熟练度失败，请重试');
        }
      }
      })
      .on("mouseover", function(event, d) {
        // 找到相关路径的节点和连线
        const { pathNodes, pathLinks } = findRelatedPath(d, data.nodes, data.links);

        // 高亮相关连接和箭头
        link
          .attr("stroke-opacity", l => pathLinks.has(l) ? 1 : 0.2)
          .attr("stroke-width", l => pathLinks.has(l) ? 3 : 1.5)
          .attr("marker-end", l => {
            if (pathLinks.has(l)) {
              const value = l.value || 1;
              return value > 2 ? "url(#arrow-fancy)" : "url(#arrow-highlight)";
            } else {
              const value = l.value || 1;
              return value > 2 ? "url(#arrow-fancy)" : "url(#arrow)";
            }
          });

        // 为路径节点添加炫彩边框
        node.each(function(nodeD) {
          const nodeElement = d3.select(this);
          if (pathNodes.has(nodeD.id)) {
            // 添加炫彩边框
            nodeElement.select("circle")
               .attr("stroke", "url(#rainbow-gradient)")
                .attr("stroke-width", 4)
                .attr("stroke-dasharray", null) // 移除虚线
                .attr("r", 28)
                .style("filter", "blur(2px)"); // 添加模糊效果

            // 添加发光效果
            nodeElement.select("circle")
              .style("filter", "drop-shadow(0 0 8px rgba(169, 169, 169, 0.6))");  // 浅蓝灰色
          }
        });

        d3.select(this).raise();
      })
      .on("mouseout", function() {
        // 恢复默认样式
        link
          .attr("stroke-opacity", 0.7)
          .attr("stroke-width", d => 1.5 + Math.sqrt(d.value || 1) * 0.8)
          .attr("marker-end", l => {
            const value = l.value || 1;
            return value > 2 ? "url(#arrow-fancy)" : "url(#arrow)";
          });

        // 移除所有节点的炫彩边框效果
        node.each(function() {
          const nodeElement = d3.select(this);
          nodeElement.select("circle")
            .attr("stroke", borderColor)
            .attr("stroke-width", borderWidth)
            .attr("stroke-dasharray", null)
            .attr("r", 25)
            .style("filter", null);
        });
      });

    // 添加节点圆圈
    node.append("circle")
      // .attr("r", d => 15 + (d.mastery || 0) * 15)    // 节点半径 - 基于掌握度
      .attr("r", d => 25)    // 节点半径 - 基于掌握度
      .attr("fill", d => masteryColor(d))
      .attr("stroke", d => borderColor(d))
      .attr("stroke-width", d => borderWidth(d))
      // .attr("fill-opacity", 0.8)
      .attr("class", d => highlightedNodes.has(d.id) ? "highlighted-node" : "");

    // 添加节点文本
    node.append("text")
      .attr("dy", 4)
      .attr("text-anchor", "middle")
      .text(d => d.id.split('-')[0])   // 节点名称文本  // 显示ID的第一部分
      .attr("fill", "#414141")
      .style("font-size", "10px")
      .style("font-weight", "bold")  // 添加这行代码来加粗字体
      .style("pointer-events", "none");

    // 添加掌握度文本
    node.append("text")
      .attr("dy", 25)
      .attr("text-anchor", "middle")
      .text(d => (d.mastery * 100).toFixed(0) + "%")    // 掌握度百分比文本
      .attr("fill", "#333")
      .style("font-size", "9px")
      .style("pointer-events", "none");

    // 为没有前置依赖的节点添加开始标记（深蓝色圆角矩形 + 白色三角形）
    const nodesWithNoPrerequisites = data.nodes.filter(node =>
      !data.links.some(link => link.target.id === node.id)
    );

    // 为这些节点添加开始标记
    const startNodes = node.filter(d => nodesWithNoPrerequisites.some(startNode => startNode.id === d.id));

    // 添加深蓝色圆角矩形背景
    startNodes.append("rect")
      .attr("x", -22)
      .attr("y", -28)
      .attr("width", 20)
      .attr("height", 16)
      .attr("rx", 4) // 圆角半径
      .attr("ry", 4) // 圆角半径
      .attr("fill", "#3561a1") // 深蓝色
      .attr("stroke", "#3561a1")
      .attr("stroke-width", 1.5)
      .attr("class", "start-node-background");

    // 最大的三角形高度版本（几乎填满矩形）
    startNodes.append("path")
      .attr("d", "M -16 -24 L -16 -16 L -8 -20 Z") // 高度增加到8个单位
      .attr("fill", "#ffffff")

    // 创建缩放行为
    const zoom = d3.zoom()
      .scaleExtent([0.1, 5])  // 缩放范围
      .on("zoom", (event) => {
        zoomableGroup.attr("transform", event.transform);
      });

    svg.call(zoom);

    // 初始化节点位置 - 使用圆形布局作为起始点，帮助减少连线交错
    const initialRadius = Math.min(width, height) * 0.4;
    const initialAngle = 2 * Math.PI / data.nodes.length;

    data.nodes.forEach((node, i) => {
      node.x = width / 2 + initialRadius * Math.cos(initialAngle * i);
      node.y = height / 2 + initialRadius * Math.sin(initialAngle * i);
    });

    // 增加模拟的迭代次数以获得更好的布局
    simulation.alpha(1).restart();
    simulation.alphaDecay(0.02); // 减慢衰减速度，让布局更充分

    // 更新力导向图 - 等待布局稳定
    let stabilizationTicks = 0;
    const requiredStabilizationTicks = 200; // 增加稳定所需的迭代次数
    const stabilizationThreshold = 0.001; // 运动阈值
    let previousLayout = [];

    simulation.on("tick", () => {
      // 记录节点位置用于稳定性检查
      if (stabilizationTicks === 0) {
        previousLayout = data.nodes.map(d => ({x: d.x, y: d.y}));
      }

      link
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      node.attr("transform", d => `translate(${d.x},${d.y})`);

      stabilizationTicks++;

      // 检查布局是否稳定
      if (!isStabilized && stabilizationTicks >= requiredStabilizationTicks) {
        let isStable = true;
        for (let i = 0; i < data.nodes.length; i++) {
          const current = data.nodes[i];
          const prev = previousLayout[i];
          const dx = Math.abs(current.x - prev.x);
          const dy = Math.abs(current.y - prev.y);
          if (dx > stabilizationThreshold || dy > stabilizationThreshold) {
            isStable = false;
            break;
          }
        }

        if (isStable || stabilizationTicks > requiredStabilizationTicks * 2) {
          setIsStabilized(true);
        } else {
          previousLayout = data.nodes.map(d => ({x: d.x, y: d.y}));
        }
      }
    });

    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [data, highlightedNodes]);

  return (
    <div className="network-graph-container" ref={containerRef} style={{width: '100%', height: '100%'}}>
      <h3 className="graph-title">{title || `Level ${level} 知识网络`}</h3>
      <svg ref={svgRef} className="network-graph" style={{width: '100%', height: '600px'}}></svg>
    </div>
  );
};

export default NetworkGraph;