<script lang="ts" module>
  import alert from 'feather-icons/dist/icons/alert-triangle.svg?raw';
  import calendar from 'feather-icons/dist/icons/calendar.svg?raw';
  import check from 'feather-icons/dist/icons/check.svg?raw';
  import chevronDown from 'feather-icons/dist/icons/chevron-down.svg?raw';
  import chevronLeft from 'feather-icons/dist/icons/chevron-left.svg?raw';
  import chevronRight from 'feather-icons/dist/icons/chevron-right.svg?raw';
  import chevronUp from 'feather-icons/dist/icons/chevron-up.svg?raw';
  import externalLink from 'feather-icons/dist/icons/external-link.svg?raw';
  import fileText from 'feather-icons/dist/icons/file-text.svg?raw';
  import info from 'feather-icons/dist/icons/info.svg?raw';
  import lock from 'feather-icons/dist/icons/lock.svg?raw';
  import logOut from 'feather-icons/dist/icons/log-out.svg?raw';
  import monitor from 'feather-icons/dist/icons/monitor.svg?raw';
  import more from 'feather-icons/dist/icons/more-horizontal.svg?raw';
  import plus from 'feather-icons/dist/icons/plus.svg?raw';
  import restart from 'feather-icons/dist/icons/rotate-ccw.svg?raw';
  import search from 'feather-icons/dist/icons/search.svg?raw';
  import send from 'feather-icons/dist/icons/send.svg?raw';
  import trash from 'feather-icons/dist/icons/trash-2.svg?raw';
  import user from 'feather-icons/dist/icons/user.svg?raw';
  import x from 'feather-icons/dist/icons/x.svg?raw';

  /** Só o desenho interno: o <svg> e o traço são do sistema. */
  const inner = (svg: string): string => svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');

  const ICONS = {
    'alert-triangle': inner(alert),
    calendar: inner(calendar),
    check: inner(check),
    'chevron-down': inner(chevronDown),
    'chevron-left': inner(chevronLeft),
    'chevron-right': inner(chevronRight),
    'chevron-up': inner(chevronUp),
    'external-link': inner(externalLink),
    'file-text': inner(fileText),
    info: inner(info),
    lock: inner(lock),
    'log-out': inner(logOut),
    monitor: inner(monitor),
    'more-horizontal': inner(more),
    plus: inner(plus),
    'rotate-ccw': inner(restart),
    search: inner(search),
    send: inner(send),
    'trash-2': inner(trash),
    user: inner(user),
    x: inner(x),
  };

  export type IconName = keyof typeof ICONS;
</script>

<script lang="ts">
  let { name, size = 18 }: { name: IconName; size?: number } = $props();
</script>

<svg
  class="ico"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- desenho estático do pacote feather-icons -->
  {@html ICONS[name]}
</svg>
