import { TOOLS } from "./config";
import { HomeScene, LogLine } from "./HomeScene";
import { PRINT_SNAPSHOT_HOME, PRINT_SNAPSHOT_LOG } from "./replay";

/**
 * Static snapshot of the live Agent demo, for the printable scenario: same scene, same
 * ReAct trace, no network, no audio, no interactivity. Own module = the print bundle never
 * imports `AgentDemo`.
 */
export function AgentDemoPrintSlide() {
  return (
    <div className="layout layout-agent">
      <div className="agent-head">
        <div>
          <p className="kicker accent">演示快照 · 你说，它自己调用工具</p>
          <h2>一个会照顾家的 Agent</h2>
        </div>
        <p className="agent-head-note">
          灯 · 窗帘 · 音箱，都只是三个普通的开关。
          <br />
          看看模型怎么自己决定：先调哪个、再调哪个。
        </p>
      </div>

      <div className="agent-body">
        <div className="agent-scene-col">
          <HomeScene home={PRINT_SNAPSHOT_HOME} animate={false} />
        </div>

        <div className="agent-panel">
          <div className="agent-toolbar">
            <div className="agent-toolbar-left">
              <span className="agent-switch is-on">
                <i />
                工具 已接上
              </span>
              <span className="agent-toolcount">ReAct 轨迹示例 · {TOOLS.length} 个工具</span>
            </div>
          </div>

          <div className="agent-log">
            {PRINT_SNAPSHOT_LOG.map((e, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: constant snapshot array
              <LogLine key={i} e={e} animate={false} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
