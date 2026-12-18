import {parseArgs} from 'node:util';

import chalk from 'chalk';
import {table} from 'table';

const {green, dim, magenta, bold} = chalk;

const NODE_VERSIONS_DIST = 'https://nodejs.org/dist/';
const NODE_VERSIONS_INDEX = `${NODE_VERSIONS_DIST}index.json`;

interface NodeJsVersionExtra {
  versionRaw: string;
  url: string;
}

interface NodeJsVersion {
  version: string;
  date: string;
  files: string[];
  npm?: string;
  v8: string;
  uv?: string;
  zlib?: string;
  openssl?: string;
  modules?: string;
  lts?: string | undefined;
  security: boolean;
  extra: NodeJsVersionExtra;
}

type NodeJsVersionRaw = Omit<NodeJsVersion, 'lts' | 'extra'> & {
  lts?: string | false;
};

const getNodeJsAllVersions = async (): Promise<NodeJsVersion[]> => {
  const response = await fetch(NODE_VERSIONS_INDEX);
  const json: NodeJsVersionRaw[] = await response.json();

  return json.map(elem => ({
    ...elem,
    lts: elem.lts === false ? undefined : elem.lts,
    extra: {
      versionRaw: elem.version.replace('v', ''),
      url: `${NODE_VERSIONS_DIST + elem.version}/`,
    },
  }));
};

const getNodeJsMajorVersions = async (): Promise<NodeJsVersion[]> => {
  const versions = await getNodeJsAllVersions();

  let currentMajor: string | undefined;

  return versions.filter(elem => {
    const majorVersion = elem.version.split('.')[0];

    if (currentMajor !== majorVersion) {
      currentMajor = majorVersion;
      return true;
    }

    return false;
  });
};

const {values: args} = parseArgs({
  options: {
    help: {type: 'boolean', short: 'h'},
    all: {type: 'boolean', short: 'a'},
    json: {type: 'boolean', short: 'j'},
    date: {type: 'boolean', short: 'd'},
  },
  strict: false,
});

if (args.help) {
  const cmd = `${dim('$')} ${green('nodever')}`;

  console.log(
    [
      '',
      dim('# every last major version'),
      cmd,
      '',
      dim('# sort by release date'),
      `${cmd} -d`,
      `${cmd} --date`,
      '',
      dim('# all versions'),
      `${cmd} -a`,
      `${cmd} --all`,
      '',
      dim('# json output'),
      `${cmd} -j`,
      `${cmd} --json`,
      '',
      dim('# combine flags'),
      `${cmd} -ajd`,
    ].join('\n'),
  );

  process.exit(0);
}

const versions = args.all ? await getNodeJsAllVersions() : await getNodeJsMajorVersions();

const sortByDate = (a: NodeJsVersion, b: NodeJsVersion): number =>
  Date.parse(a.date) - Date.parse(b.date);

if (args.json) {
  console.log(JSON.stringify(args.date ? versions.toSorted(sortByDate) : versions));
} else {
  const currentYear = String(new Date().getFullYear());

  const header = ['nodejs', 'date', 'lts', 'npm', 'v8', 'uv', 'zlib', 'openssl'].map(elem =>
    dim(bold(elem)),
  );

  const formattedVersions = [
    header,
    ...versions
      .toReversed()
      .toSorted((a, b) => (args.date ? sortByDate(a, b) : 0))
      .map(elem => [
        green(elem.extra?.versionRaw ?? ''),
        elem.date?.startsWith(currentYear) ? elem.date : dim(elem.date ?? ''),
        magenta(elem.lts ?? ''),
        dim(elem.npm ?? ''),
        dim(elem.v8 ?? ''),
        dim(elem.uv ?? ''),
        dim(elem.zlib ?? ''),
        dim(elem.openssl ?? ''),
      ]),
    header,
  ];

  console.log(table(formattedVersions));
}
