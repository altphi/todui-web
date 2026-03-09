import styles from './StatusBar.module.css'

interface StatusBarProps {
  syncConnected: boolean
}

export function StatusBar(props: StatusBarProps) {
  return (
    <div class={styles.bar}>
      <div class={styles.keys}>
        <span class={styles.key}><span class={styles.kbd}>j/k</span> navigate</span>
        <span class={styles.key}><span class={styles.kbd}>Space</span> done</span>
        <span class={styles.key}><span class={styles.kbd}>a</span> add</span>
        <span class={styles.key}><span class={styles.kbd}>e</span> edit</span>
        <span class={styles.key}><span class={styles.kbd}>J/K</span> reorder</span>
        <span class={styles.key}><span class={styles.kbd}>x</span> select</span>
        <span class={styles.key}><span class={styles.kbd}>m</span> move</span>
        <span class={styles.key}><span class={styles.kbd}>/</span> search</span>
        <span class={styles.key}><span class={styles.kbd}>?</span> help</span>
      </div>
      <div>
        {props.syncConnected ? 'synced' : 'offline'}
      </div>
    </div>
  )
}
