import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'compareDelta' })
export class CompareDeltaPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '–';
    }
    const rounded = Number.isInteger(value) ? value : Math.round(value * 100) / 100;
    return rounded > 0 ? `+${rounded}` : `${rounded}`;
  }
}

@Pipe({ name: 'comparePercent' })
export class ComparePercentPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '–' : `${Math.round(value * 100)} %`;
  }
}

@Pipe({ name: 'compareValue' })
export class CompareValuePipe implements PipeTransform {
  transform(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '–';
    }
    if (Array.isArray(value)) {
      return value.map((item) => (typeof item === 'number' ? item.toFixed(5) : String(item))).join(', ');
    }
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }
}
