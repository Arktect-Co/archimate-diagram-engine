import { expect } from 'chai';

import { dia, shapes } from 'jointjs';
import { ViewRenderer, ViewSettings } from '../../../src';
import { checkModelsEquality } from '../utils/equality_checker';
import referenceView from '../data/complete/reference_view.json';

describe('Diagram Rendering', () => {
  describe('Complete Rendering', () => {
    it('Should create a mirrored JointJS graph from a view', () => {
      const outputGraph = new dia.Graph({}, { cellNamespace: shapes });

      ViewRenderer.renderToGraph(
        outputGraph,
        referenceView.viewNodes,
        referenceView.viewRelationships,
        new ViewSettings({
          style: 'hybrid',
          darkColor: 'black',
          lightColor: 'white',
          defaultWidth: 140,
          defaultHeight: 50,
        }),
      );

      const isModelsEquality = checkModelsEquality(referenceView, outputGraph.toJSON());

      expect(isModelsEquality).to.equal(true);
    });

    it('Should serialize and reload valid graph structure across all styles', () => {
      const fillsByStyle: Record<string, Set<string>> = {};

      for (const style of ['hybrid', 'layered', 'element'] as const) {
        const outputGraph = new dia.Graph({}, { cellNamespace: shapes });

        ViewRenderer.renderToGraph(
          outputGraph,
          referenceView.viewNodes,
          referenceView.viewRelationships,
          new ViewSettings({
            style,
            darkColor: 'black',
            lightColor: 'white',
            textColor: 'black',
            textSize: 12,
            defaultWidth: 140,
            defaultHeight: 50,
            borderWidth: 0.8,
            edgeWidth: 0.8,
          }),
        );

        const serialized = outputGraph.toJSON();
        const reloadedGraph = new dia.Graph({}, { cellNamespace: shapes });
        reloadedGraph.fromJSON(serialized);

        const elements = reloadedGraph.getElements();
        const links = reloadedGraph.getLinks();
        const elementIds = new Set(elements.map(el => String(el.id)));

        expect(elements.length).to.equal(referenceView.viewNodes.length * 2);
        expect(links.length).to.equal(referenceView.viewRelationships.length);
        expect(serialized.cells.length).to.equal(elements.length + links.length);

        for (const link of links) {
          const sourceId = link.getSourceElement()?.id;
          const targetId = link.getTargetElement()?.id;
          expect(elementIds.has(String(sourceId))).to.equal(true);
          expect(elementIds.has(String(targetId))).to.equal(true);
        }

        const expectedParents = referenceView.viewNodes.filter(n => n.parent !== null);
        for (const childNode of expectedParents) {
          const cell = reloadedGraph.getCell(childNode.viewNodeId);
          expect(cell?.parent()).to.equal(childNode.parent);
        }

        fillsByStyle[style] = new Set(
          elements
            .map(el => el.attr('body/fill'))
            .filter((fill): fill is string => typeof fill === 'string'),
        );
      }

      expect(fillsByStyle.layered.size).to.equal(2);
      expect(fillsByStyle.hybrid.size).to.be.greaterThan(fillsByStyle.layered.size);
      expect(fillsByStyle.element.size).to.be.greaterThan(fillsByStyle.layered.size);
      expect([...fillsByStyle.element]).to.not.deep.equal([...fillsByStyle.hybrid]);
    });
  });
});
