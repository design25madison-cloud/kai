export default function Toast({ vm }) {
  return (
    <div className="toast" role="status">
      <span>{vm.toast}</span>
      {vm.hasUndo && (
        <button className="toast__undo" type="button" onClick={vm.doUndo}>Undo</button>
      )}
    </div>
  );
}
